// Hybrid25D camera 3 (TOI study): named shots on top of camera.ts. Every preset returns a CamTrack and takes `port` so the
// same beat works in 16:9 and 9:16 (`both()` builds the pair for { cam, cam9 }). Numbers: docs/studies/toi-2026-12.md.
import type { CamKey, CamTrack, V3 } from "./runtime";
import { WORLD_FIG_H as H } from "./metrics";
import { frame, ots, staticCam, dollyIn, trackFollow, withShake, handheld, impactShake, FrameOpts, LENS } from "./camera";
import { hash } from "./motion";

/** edit rhythm measured on 10,541 shots. Use cutPlan3() to split narration into shots */
export const PACING3 = { action: [28, 34], feeling: [22, 26], minCutsPerMin: 20, medianS: 1.7, shotS: [1.2, 2.2], maxS: 4, hookCuts30s: 14, newPlaceS: 20, establishS: 1.6, reactionS: 0.9, insertS: 0.8, wordsPerShot: [5, 8], wordAfterCutS: [0.06, 0.11], pushPerS: 0.065, movingShare: 0.12, feetInsertEveryS: 20, endHoldS: [4, 10],
  story: { minCutsPerMin: 16, maxCutsPerMin: 27, medianS: [2.2, 3.4], maxS: 6, hookCuts30s: 8 } } as const; // story = told scenes and dialogue: calm, never rushed
/** safe boxes as fractions of the frame (x0, y0, x1, y1). Faces and the important hand stay inside `face`, burned captions inside `caption`; in 9:16 the player UI covers the right edge and the bottom */
export const SAFE3 = { land: { face: [0.06, 0.06, 0.94, 0.78], caption: [0.12, 0.82, 0.88, 0.96] }, port: { face: [0.07, 0.12, 0.86, 0.62], caption: [0.08, 0.64, 0.84, 0.76], ui: [0.86, 0.45, 1, 0.9] } } as const;

type O = FrameOpts & { dur?: number }; type P = { t: number; p: V3 }[];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], rad = (d: number) => (d * Math.PI) / 180;
const lens = (port?: boolean, l: keyof typeof LENS = "normal") => (port ? LENS[l].port : LENS[l].land), toward = (k: CamKey, u: number): CamKey => ({ ...k, pos: [k.pos[0] + (k.look[0] - k.pos[0]) * u, k.pos[1] + (k.look[1] - k.pos[1]) * u, k.pos[2] + (k.look[2] - k.pos[2]) * u] });
/** camera looking at a point from yaw / pitch (deg) and distance (m) */
export const lookAt3 = (p: V3, o: { yaw?: number; pitch?: number; dist: number; fov?: number; roll?: number; port?: boolean; lift?: number }): CamKey => { const y = rad(o.yaw ?? 0), q = rad(o.pitch ?? 0); return { pos: [p[0] + Math.sin(y) * Math.cos(q) * o.dist, Math.max(0.06, p[1] + Math.sin(q) * o.dist + (o.lift ?? 0)), p[2] + Math.cos(y) * Math.cos(q) * o.dist], look: p, fov: o.fov ?? lens(o.port), roll: o.roll ? rad(o.roll) : undefined }; };
/** fit a row of people (feet points) into the frame with head room; works for two to twenty */
const fit = (ps: V3[], o: O): CamKey => { const x0 = Math.min(...ps.map((p) => p[0])), x1 = Math.max(...ps.map((p) => p[0])), z = ps.reduce((s, p) => s + p[2], 0) / ps.length, y = Math.min(...ps.map((p) => p[1])), fov = lens(o.port, o.lens ?? "normal"), asp = o.port ? 9 / 16 : 16 / 9, need = Math.max(H * (o.scale ?? 1) * 1.28, (x1 - x0 + 1.15) / asp), d = need / 2 / Math.tan(rad(fov / 2));
  return lookAt3([(x0 + x1) / 2, y + need * (o.port ? 0.42 : 0.44), z], { yaw: o.yaw ?? 0, pitch: o.angle === "low" ? -8 : o.angle === "high" ? 24 : 3, dist: d, fov, roll: o.roll }); };

export const cam3 = {
  // ---- hold and push ----
  /** push 5-8 % per second that STOPS at `stop` (s): when the person starts to talk or the reveal lands */
  push: (k: CamKey, o: { dur: number; stop?: number; perS?: number }): CamTrack => { const s = Math.min(o.dur, o.stop ?? o.dur), e = toward(k, Math.min(0.45, (o.perS ?? PACING3.pushPerS) * s)); return { a: k, b: e, ease: "linear", keys: [{ t: s, k: e, ease: "linear" }] }; },
  /** almost still: 1 % drift keeps a held frame alive */
  breathe: (k: CamKey, dur = 2): CamTrack => dollyIn(k, 0.01 * dur, "linear"),
  /** crash zoom at t in 4 frames, tiny overshoot, then hold */
  crash: (k: CamKey, t = 0.2, amt = 0.5): CamTrack => { const f1 = { ...k, fov: k.fov * (1 - amt) }, f0 = { ...k, fov: f1.fov * 0.95 }; return { a: k, ease: "linear", keys: [{ t, k, ease: "snap" }, { t: t + 4 / 30, k: f0, ease: "out" }, { t: t + 8 / 30, k: f1, ease: "linear" }], b: f1 }; },
  /** dolly zoom: the face keeps its size, the world stretches (dread, realisation) */
  vertigo: (k: CamKey, dur: number, amt = 0.42): CamTrack => { const D = Math.hypot(k.pos[0] - k.look[0], k.pos[1] - k.look[1], k.pos[2] - k.look[2]), w = D * Math.tan(rad(k.fov / 2)), n = 6, at = (u: number): CamKey => { const q = toward(k, amt * u), d = D * (1 - amt * u); return { ...q, fov: (2 * Math.atan(w / d) * 180) / Math.PI }; }; return { a: k, b: at(1), ease: "linear", keys: Array.from({ length: n - 1 }, (_, i) => ({ t: ((i + 1) / n) * dur, k: at((i + 1) / n), ease: "linear" as const })) }; },
  // ---- faces ----
  face: (at: V3, o: O = {}) => staticCam(frame(at, { size: "mcu", side: 0.06, ...o })), eyes: (at: V3, o: O = {}) => { const k = frame(at, { size: "ecu", lens: "tele", ...o }), d = at[1] + 0.735 * H * (o.scale ?? 1) - k.look[1]; return staticCam({ ...k, pos: [k.pos[0], k.pos[1] + d, k.pos[2]], look: [k.look[0], k.look[1] + d, k.look[2]] }); }, /* the eyes of the hero sit at 0.735 H; other builds: scale */ dutchFace: (at: V3, o: O = {}) => withShake(staticCam(frame(at, { size: "cu", roll: 9, ...o })), handheld(0.01, 1.1)),
  /** reaction insert: cu, 0.6-0.9 s, cut on the word that causes it */
  react: (at: V3, o: O = {}) => staticCam(frame(at, { size: "cu", ...o })),
  // ---- people together ----
  two: (a: V3, b: V3, o: O = {}) => staticCam(fit([a, b], o)), group: (ps: V3[], o: O = {}) => staticCam(fit(ps, o)),
  /** three (or more) heads in a row, shoulders up: jury, students, guards */
  heads: (ps: V3[], o: O = {}): CamTrack => { const k = fit(ps, o), y = Math.min(...ps.map((p) => p[1])) + H * 0.78 * (o.scale ?? 1); return staticCam(toward({ ...k, look: [k.look[0], y, k.look[2]], pos: [k.pos[0], y + 0.05, k.pos[2]] }, o.port ? 0.05 : 0.18)); },
  /** dirty over-the-shoulder: the near shoulder fills a corner, the talker sits in the clean two thirds */
  /** over the shoulder for flat people: `from` stands at the frame edge (set `back: true` on that actor), `to` is clear of it. 16:9 and 9:16 */
  over: (from: V3, to: V3, o: { port?: boolean; scale?: number; shoulder?: 1 | -1 } = {}) => { const s = H * (o.scale ?? 1), dx = to[0] - from[0], dz = to[2] - from[2], d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, sh = (o.shoulder ?? 1) * (o.port ? 1.0 : 1.1); return staticCam({ pos: [from[0] - ux * 1.5 - uz * sh, from[1] + s * 0.84, from[2] - uz * 1.5 + ux * sh], look: [to[0] + uz * sh * (o.port ? 0.04 : 0.22), to[1] + s * 0.7, to[2] - ux * sh * (o.port ? 0.04 : 0.22)], fov: lens(o.port, "normal") }); },
  /** from inside the crowd: shoulders in front, the hero small and lit in the middle */
  crowdPeek: (hero: V3, back = 4.2, o: O = {}) => staticCam(lookAt3(add(hero, [0, H * 0.62, 0]), { yaw: o.yaw ?? 8, pitch: 6, dist: back, fov: o.port ? 46 : 30 })),
  /** faces leaning over the lens: put 4-6 people on a ring around `at`, the camera lies on the floor */
  ring: (at: V3, o: O = {}): CamTrack => { const k: CamKey = { pos: add(at, [0, 0.08, 0.001]), look: add(at, [0, 3, 0]), fov: o.port ? 100 : 86 }; return { a: { ...k, roll: rad(-3) }, b: { ...k, roll: rad(3) }, ease: "linear" }; },
  // ---- power and scale ----
  worm: (at: V3, o: O = {}) => staticCam(frame(at, { size: "ls", angle: "worm", lens: "ultra", yaw: 14, ...o })), heroLow: (at: V3, o: O = {}) => staticCam(frame(at, { size: "mls", angle: "low", lens: "wide", yaw: 18, ...o })), highSmall: (at: V3, o: O = {}) => staticCam(frame(at, { size: "els", angle: "high", lens: "normal", yaw: -18, ...o })), god: (at: V3, o: O = {}) => staticCam(frame(at, { size: "ls", angle: "top", lens: "wide", ...o })),
  /** straight-down plan view of an area `span` metres wide (vehicles, groups, tables) */
  plan: (c: V3, span = 8, o: O = {}): CamTrack => { const fov = lens(o.port, "normal"), asp = o.port ? 9 / 16 : 16 / 9, d = span / asp / 2 / Math.tan(rad(fov / 2)); return staticCam({ pos: [c[0], c[1] + d, c[2] + 0.01], look: c, fov, roll: o.roll ? rad(o.roll) : undefined }); },
  // ---- low and close detail ----
  /** lens on the floor between / beside the feet; the far person stands small in the gap */
  feet: (at: V3, o: O = {}) => staticCam(lookAt3(add(at, [0, 0.16, 0]), { yaw: o.yaw ?? 12, pitch: 2, dist: o.port ? 1.25 : 1.0, fov: o.port ? 62 : 46 })), gap: (near: V3, far: V3, o: O = {}) => staticCam({ pos: add(near, [0.05, 0.14, 0.75]), look: add(far, [0, 0.62, 0]), fov: o.port ? 60 : 44 }),
  /** hands, a number, a button: macro on any world point */
  macro: (p: V3, o: { yaw?: number; pitch?: number; dist?: number; port?: boolean; roll?: number } = {}) => staticCam(lookAt3(p, { yaw: o.yaw ?? 6, pitch: o.pitch ?? 10, dist: o.dist ?? 0.62, fov: o.port ? 46 : 32, roll: o.roll })),
  // ---- moving people ----
  /** profile tracking with lead room in front (dir +1 = runs to the right) */
  side: (path: P, o: O & { dir?: 1 | -1 } = {}) => trackFollow(frame(path[0].p, { size: o.port ? "ms" : "mls", side: 0.32 * (o.dir ?? 1), ...o }), path),
  /** the runner comes at the lens: the camera backs away in front of them */
  lead: (path: P, o: O = {}): CamTrack => { const a = path[0].p, b = path[path.length - 1].p, yaw = (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI; return withShake(trackFollow(frame(a, { size: "ms", angle: "low", lens: "wide", yaw: yaw + 8, ...o }), path), handheld(0.014, 1.6)); },
  chase: (path: P, o: O = {}): CamTrack => { const a = path[0].p, b = path[path.length - 1].p, yaw = (Math.atan2(b[0] - a[0], b[2] - a[2]) * 180) / Math.PI + 180; return withShake(trackFollow(frame(a, { size: "mls", lens: "wide", yaw: yaw - 10, ...o }), path), handheld(0.016, 1.8)); },
  /** they run past a locked camera: pan follows late, then stops on what they left behind */
  passBy: (k: CamKey, target: V3, t = 0.5): CamTrack => ({ a: k, b: { ...k, look: target }, ease: "out", keys: [{ t: t, k, ease: "snap" }] }),
  // ---- reveals ----
  /** starts on a detail and pulls back until the whole joke is visible */
  pullReveal: (detail: V3, wide: CamKey, o: { dur: number; start?: number }): CamTrack => { const k0: CamKey = { ...wide, pos: add(detail, [(wide.pos[0] - detail[0]) * (o.start ?? 0.22), (wide.pos[1] - detail[1]) * (o.start ?? 0.22), (wide.pos[2] - detail[2]) * (o.start ?? 0.22)]), look: detail }; return { a: k0, b: wide, ease: "inout" }; },
  tiltUp: (at: V3, o: O = {}): CamTrack => { const k = frame(at, { size: "ms", angle: "low", ...o }); return { a: { ...k, look: add(at, [0, 0.18, 0]) }, b: k, ease: "inout" }; }, craneUp: (at: V3, o: O & { rise?: number } = {}): CamTrack => { const k = frame(at, { size: "mls", lens: "wide", ...o }), r = o.rise ?? 4.5; return { a: k, b: { ...k, pos: add(k.pos, [0, r, r * 0.7]) }, ease: "inout" }; },
  /** orbit around a frozen moment (use with acts that hold) */
  freezeOrbit: (at: V3, deg = 50, dur = 1.6, o: O = {}): CamTrack => { const key = (u: number) => frame(at, { size: "mls", angle: "low", lens: "wide", ...o, yaw: (o.yaw ?? -deg / 2) + deg * u }); return { a: key(0), b: key(1), ease: "linear", keys: [0.2, 0.4, 0.6, 0.8].map((u) => ({ t: u * dur, k: key(u * u * (3 - 2 * u)), ease: "linear" as const })) }; },
  // ---- vehicles ----
  carNose: (p: V3, yaw = 0, o: { port?: boolean; len?: number } = {}) => staticCam(lookAt3(add(p, [0, 0.75, 0]), { yaw: yaw + 28, pitch: 4, dist: (o.len ?? 4.3) * (o.port ? 1.55 : 1.05), fov: o.port ? 60 : 42 })), carSide: (p: V3, o: { port?: boolean; len?: number } = {}) => staticCam(lookAt3(add(p, [0, 0.85, 0]), { pitch: 2, dist: (o.len ?? 4.3) * (o.port ? 2.0 : 1.12), fov: o.port ? 58 : 40 })),
  /** driver and passenger through the windscreen, over the dash onto the hands (p = seat point between the front seats, nose along +x) */
  windscreen: (p: V3, o: { port?: boolean } = {}) => staticCam({ pos: add(p, [2.45, 1.2, 0]), look: add(p, [0, 0.74, 0]), fov: o.port ? 50 : 36 }),
  wheel: (p: V3, o: { port?: boolean } = {}) => staticCam(lookAt3(p, { yaw: 24, pitch: 1, dist: 1.25, fov: o.port ? 58 : 44 })),
  // ---- energy ----
  /** heavy step / landing: one shake per time in `ts` */
  bumps: (c: CamTrack, ts: number[], amp = 0.045): CamTrack => withShake(c, ...ts.map((t) => impactShake(t, amp))), tense: (c: CamTrack, amp = 0.014) => withShake(c, handheld(amp, 1.3)),
  /** same framing, new number: the rule meter (watch, shoe display, dial). Reuse this exact key 8-12 times in a film */
  meter: (p: V3, o: { port?: boolean } = {}) => staticCam(lookAt3(p, { yaw: -4, pitch: 14, dist: 0.5, fov: o.port ? 48 : 30 })),
};
/** the 16:9 and the 9:16 camera of one beat: both((port) => cam3.face(at, { port })) */
export const both = (f: (port: boolean) => CamTrack): { cam: CamTrack; cam9: CamTrack } => ({ cam: f(false), cam9: f(true) });
/** shot lengths for a stretch of narration. Snaps to `gaps` (pauses / phrase starts from speech3.cutPoints) when one is within 0.35 s */
export const cutPlan3 = (dur: number, o: { kind?: "action" | "feeling" | "hook"; seed?: number; gaps?: number[] } = {}): number[] => {
  const med = o.kind === "feeling" ? 2.4 : o.kind === "hook" ? 1.5 : 1.8, cuts: number[] = []; let t = 0, i = 0; while (dur - t > med * 1.45) { let n = t + med * (0.62 + 0.8 * hash((o.seed ?? 1) * 3.7 + i++)); const g = o.gaps?.filter((x) => Math.abs(x - n) < 0.35 && x - t > 0.5).sort((a, b) => Math.abs(a - n) - Math.abs(b - n))[0]; if (g !== undefined) n = g; n = Math.round(n * 30) / 30; cuts.push(n - t); t = n; } cuts.push(dur - t); return cuts; };
/** quick self-check of an edit: returns the rules it breaks (empty = fine) */
export const pacingCheck = (shots: number[], sets: string[] = [], pace: "fast" | "story" = "fast"): string[] => { const Y = PACING3.story, slow = pace === "story", P = slow ? { min: Y.minCutsPerMin, med: Y.medianS[1], hook: Y.hookCuts30s, max: Y.maxS } : { min: PACING3.minCutsPerMin, med: 2.2, hook: PACING3.hookCuts30s, max: PACING3.maxS }; const T = shots.reduce((a, b) => a + b, 0), out: string[] = [], s = [...shots].sort((a, b) => a - b), med = s[Math.floor(s.length / 2)], cpm = (shots.length / T) * 60; if (cpm < P.min) out.push(`only ${cpm.toFixed(1)} cuts per minute (min ${P.min})`); if (med > P.med) out.push(`median shot ${med.toFixed(2)} s (max ${P.med})`); if (slow && cpm > Y.maxCutsPerMin) out.push(`${cpm.toFixed(1)} cuts per minute feels rushed (story pace: max ${Y.maxCutsPerMin})`); if (slow && med < Y.medianS[0]) out.push(`median shot ${med.toFixed(2)} s feels rushed (story pace: min ${Y.medianS[0]})`);
  let t = 0, n = 0; for (const d of shots) { if (t < 30) n++; t += d; } if (T >= 30 && n < P.hook) out.push(`${n} shots in the first 30 s (min ${P.hook})`); shots.slice(0, -1).forEach((d, i) => { if (d > P.max + 0.01) out.push(`shot ${i + 1} lasts ${d.toFixed(1)} s`); }); if (sets.length === shots.length) { let u = 0; for (let i = 0; i < shots.length; i++) { u = i && sets[i] !== sets[i - 1] ? 0 : u; u += shots[i]; if (u > PACING3.newPlaceS + 0.5) { out.push(`same place for ${u.toFixed(0)} s at shot ${i + 1}`); u = 0; } } } return out; };
void mid;
