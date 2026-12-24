// Hybrid25D camera flow 3: a camera that is alive, swift moves inside a shot, and joins that carry the motion across a cut. Opt-in: a beat that does not use it keeps every pixel.
// Story pace (owner's rule): a fluid move belongs to a change of SCENE and lies in the pause after a sentence. Inside a scene and while somebody talks the camera is calm.
// Numbers: docs/studies/ricksclips-2026-12.md (429 s, every frame measured), slowed down for told stories. Rules, and when NOT to move: rules/HYBRID-25D-V3.md section 7b.
//   live3   calm shots: push, reveal, drift, follow, travel (one slow way between two framings), hold (hold = locked on purpose)
//   flow3   joins over a change of scene: glide (the default), melt, motion, through, wipe, bleed; whip and crash only for a shock. flow3(beats, { idOfTheSecondShot: { by: "glide", dir: "right" } })
//   swift3  one quick move inside a shot, only for a shock without words: flight (framing to framing), snap (punch-in on a point)
//   pause3  finds the pause in the voice where the change of scene goes
// Everything returns plain CamTrack data with one key per frame, so any frame renders alone and both render tabs agree.
import type { Beat } from "./showcase";
import type { CamKey, CamTrack, V3 } from "./runtime";
import { camAt } from "./runtime";
import { CAMBOX3 } from "./cambox3";
import { clamp01, hash, lerp, smooth } from "./motion";

export type Energy3 = "calm" | "normal" | "snappy";
export type Dir3 = "left" | "right" | "up" | "down" | "in" | "out";
/** measured on the reference (medians) and the limits the check script holds every shot to. Speeds in picture widths per second, zoom in log size per second (0.02 = 2 % a second) */
export const FLOW3 = {
  push: { calm: 0.014, normal: 0.026, snappy: 0.045 }, drift: { calm: 0.008, normal: 0.014, snappy: 0.024 },
  swiftFrames: [16, 30, 54], peakAt: 0.4, swiftSpeed: [0.6, 1.0, 3.3], meltFrames: [10, 16, 20], stillS: [0.4, 1.4],
  // joins: frames before and after the cut, top speed in picture widths (zoom: log size) per frame. glide = 0.6 widths a second at the cut, never a swift move
  glide: { out: 16, in: 28, v: 0.02 }, motion: { out: 14, in: 26, v: 0.028 }, wipe: { out: 16, in: 26, v: 0.024 }, bleed: { out: 14, in: 20, v: 0.0035 }, whip: { out: 10, in: 18, v: 0.11 }, crash: { out: 12, in: 22, v: 0.06 },
  passFrames: 16,      // wipe: how long the thing needs to pass the lens
  restS: 0.5,          // at least this long nothing swift happens after a swift move: the eye reads the picture
  swiftPerMin: 4,      // swift moves are for shocks. The reference makes 17 a minute: at that rate a told story feels like double speed
  talk: 0.3,           // while words are said the picture never moves faster than this (widths per second); a join lies in the pause after the sentence
} as const;
const E = { calm: 1.3, normal: 1, snappy: 0.65 }, FPS = 30, rad = (d: number) => (d * Math.PI) / 180, r5 = (v: number) => Math.round(v * 1e5) / 1e5;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a: V3) => Math.hypot(a[0], a[1], a[2]), mix = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const rightOf = (k: CamKey): V3 => { const v = sub(k.look, k.pos), h = Math.hypot(v[0], v[2]) || 1e-3; return [-v[2] / h, 0, v[0] / h]; };

/** speed 0 at both ends, top speed after 40 % of the time, soft landing (the median curve of 124 measured moves) */
export const swiftEase = (u: number) => { const x = clamp01(u); return x * x * x * (20 + x * (-45 + x * (36 - 10 * x))); };
/** frames a swift move needs: longer way = longer, but never slower than the eye wants */
export const swiftFrames = (way: number, energy: Energy3 = "normal") => Math.round(Math.max(14, Math.min(60, (18 + 24 * Math.min(1.6, way)) * E[energy])));

// ---------- one key per frame ----------
export const samples = (c: CamTrack, n: number, dur = (n - 1) / FPS): CamKey[] => { const q = { ...c, shake: undefined }; return Array.from({ length: n }, (_, i) => camAt(q, i / FPS, dur)); };
const tidy = (k: CamKey): CamKey => ({ pos: k.pos.map(r5) as V3, look: k.look.map(r5) as V3, fov: r5(k.fov), ...(k.roll ? { roll: r5(k.roll) } : {}) });
export const bake = (ks: CamKey[], extra: Partial<CamTrack> = {}): CamTrack => { const q = ks.map(tidy); return { a: q[0], b: q[q.length - 1], ease: "linear", ...(q.length > 2 ? { keys: q.slice(1, -1).map((k, i) => ({ t: (i + 1) / FPS, k, ease: "linear" as const })) } : {}), ...extra }; };
/** move the camera by x, y in picture widths / heights (+ = right, up) and z in log size (+ = closer). turn = the share done by turning; the rest slides the camera, and near and far things then move at different speeds */
export const shiftCam = (k: CamKey, x: number, y: number, z: number, asp: number, turn = 1): CamKey => { let pos = k.pos, look = k.look; const v = sub(look, pos), D = len(v) || 1e-3, th = Math.tan(rad(k.fov / 2)), r = rightOf(k), sx = x * (1 - turn) * 2 * D * th * asp, sy = y * (1 - turn) * 2 * D * th;
  if (sx || sy) { const d: V3 = [r[0] * sx, sy, r[2] * sx]; pos = add(pos, d); look = add(look, d); }
  if (x || y) { const a = x * turn * 2 * Math.atan(th * asp), b = y * turn * rad(k.fov), h = Math.hypot(v[0], v[2]), yaw = Math.atan2(v[0], -v[2]) + a, p = Math.max(-1.45, Math.min(1.45, Math.atan2(v[1], h) + b)); look = [pos[0] + Math.sin(yaw) * Math.cos(p) * D, pos[1] + Math.sin(p) * D, pos[2] - Math.cos(yaw) * Math.cos(p) * D]; }
  if (z) pos = mix(look, pos, Math.exp(-z)); return { ...k, pos, look }; };
/** one step of the picture between two cameras, in the same units (at the look distance) */
export const stepOf = (a: CamKey, b: CamKey, asp: number): { x: number; y: number; z: number } => { const va = sub(a.look, a.pos), vb = sub(b.look, b.pos), th = Math.tan(rad(a.fov / 2)), D = len(va) || 1e-3, r = rightOf(a), ya = Math.atan2(va[0], -va[2]), yb = Math.atan2(vb[0], -vb[2]), pa = Math.atan2(va[1], Math.hypot(va[0], va[2])), pb = Math.atan2(vb[1], Math.hypot(vb[0], vb[2])), dp = sub(b.pos, a.pos); let dy = yb - ya; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  const fwd = (dp[0] * va[0] + dp[1] * va[1] + dp[2] * va[2]) / D; return { x: dy / (2 * Math.atan(th * asp)) + (dp[0] * r[0] + dp[2] * r[2]) / (2 * D * th * asp), y: (pb - pa) / rad(a.fov) + (dp[1] - (fwd * va[1]) / D) / (2 * D * th), z: Math.log(D / Math.max(0.05, D - fwd)) + Math.log(th / Math.tan(rad(b.fov / 2))) }; };
/** how fast the edge of the picture travels, in picture widths per frame (the number the study and the checks use) */
export const edgeSpeed = (a: CamKey, b: CamKey, asp: number) => { const s = stepOf(a, b, asp); return Math.hypot(s.x, s.y / asp) + 0.5 * Math.abs(s.z) + 0.5 * Math.abs((b.roll ?? 0) - (a.roll ?? 0)); };

// ---------- set bounds: no empty stage edge in the picture ----------
type Box = (typeof CAMBOX3)[string];
/** true when a view ray leaves the set through its open front, a missing wall or the end of the floor */
export const voidRay = (b: Box, o: V3, d: V3): boolean => { const [room, x0, x1, y0, y1, z0, zf, side] = b;
  if (!room) { if (d[1] > -0.02) return false; const t = (y0 - o[1]) / d[1], x = o[0] + d[0] * t, z = o[2] + d[2] * t; return t > 0 && (x < x0 || x > x1 || z > zf || z < z0); }
  let best = 1e9, face = ""; const go = (t: number, f: string) => { if (t > 1e-6 && t < best) { best = t; face = f; } };
  if (d[0] < 0) go((x0 - o[0]) / d[0], "side"); if (d[0] > 0) go((x1 - o[0]) / d[0], "side"); if (d[1] < 0) go((y0 - o[1]) / d[1], "floor"); if (d[1] > 0 && y1 < 99) go((Math.abs(y1) - o[1]) / d[1], y1 < 0 ? "front" : "top"); // a set without a ceiling ends at the top of its back wall
  if (d[2] < 0) go((z0 - o[2]) / d[2], "back"); if (d[2] > 0) go((zf - o[2]) / d[2], "front");
  if (o[2] > zf) { const t = d[2] < 0 ? (zf - o[2]) / d[2] : -1, x = o[0] + d[0] * t, y = o[1] + d[1] * t; if (t < 0 || x < x0 || x > x1 || y < y0 || y > Math.abs(y1)) return true; }   // the camera stands in front of the open side
  return face === "front" || (face === "side" && !side); };
/** share of 12 x 7 view rays that would show nothing. 0 = the set fills the picture. A set without a box (a live cabin, an own set) counts as fine: h25-camera-check says so */
export const holes = (set: string | undefined, k: CamKey, asp: number): number => { const b = set ? CAMBOX3[set] : undefined; if (!b) return 0; const [room, x0, x1, y0, y1, , zf, side] = b, [px, py, pz] = k.pos; if (py < y0 + 0.12 || (room && pz < zf && ((y1 > 0 && py > y1 - 0.08) || (side && (px < x0 + 0.05 || px > x1 - 0.05))))) return 1; // the camera itself is in the floor, the ceiling or a wall
  const v = sub(k.look, k.pos), D = len(v) || 1e-3, f = [v[0] / D, v[1] / D, v[2] / D], r = rightOf(k), u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], th = Math.tan(rad(k.fov / 2)), c = Math.cos(k.roll ?? 0), s = Math.sin(k.roll ?? 0); let n = 0;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) { const a = -1 + (2 * i) / 11, e = -1 + (2 * j) / 6, X = (a * c - e * s) * th * asp, Y = (a * s + e * c) * th; if (voidRay(b, k.pos, [f[0] + r[0] * X + u[0] * Y, f[1] + r[1] * X + u[1] * Y, f[2] + r[2] * X + u[2] * Y])) n++; } return n / 84; };
/** pull a moved camera back towards its home framing until the set fills the picture (never worse than home itself) */
export const clampCam = (set: string | undefined, home: CamKey, at: (u: number) => CamKey, asp: number): number => { const ok = Math.max(0.001, holes(set, home, asp) + 0.001), good = (u: number) => holes(set, at(u), asp) <= ok; if (good(1)) return 1; let lo = 0, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (good(m)) lo = m; else hi = m; } return lo; };

// ---------- the living camera (calm shots) ----------
type L = { dur: number; port?: boolean; set?: string; energy?: Energy3 };
const asp = (port?: boolean) => (port ? 9 / 16 : 16 / 9);
/** a calm move of `way` (log size or picture widths) that is already under way on the first frame and still under way at the cut; `stop` (s) = it lands softly there (the person starts to talk, the reveal is done) */
const calm = (k: CamKey, o: L & { stop?: number }, at: (q: number) => CamKey): CamTrack => { const n = Math.max(2, Math.round(o.dur * FPS)), s = o.stop, soft = 0.5, T = s === undefined ? o.dur : Math.max(0.2, s), dist = (t: number) => (s === undefined ? t : t < T - soft ? t : T - soft + soft * (() => { const u = clamp01((t - T + soft) / soft); return u - (u * u) / 2; })()); const all = (u: number) => at(u * dist((n - 1) / FPS)), lim = clampCam(o.set, k, all, asp(o.port)); return bake(Array.from({ length: n }, (_, i) => at(lim * dist(i / FPS)))); };
export const live3 = {
  /** slow push-in, the default of a talking or thinking shot: 1.4 / 2.6 / 6 % a second */
  push: (k: CamKey, o: L & { stop?: number; at?: V3 }): CamTrack => { const v = FLOW3.push[o.energy ?? "calm"], aim = o.at ?? k.look; return calm(k, o, (q) => { const z = Math.min(0.5, v * q), u = 1 - Math.exp(-z); return { ...k, pos: mix(k.pos, aim, u), look: mix(k.look, aim, Math.min(1, u * 1.15)) }; }); },
  /** slow pull-back: what is around the person becomes the point. The camera ends on `k`, so frame the END of the shot */
  reveal: (k: CamKey, o: L & { stop?: number; amt?: number; from?: V3 }): CamTrack => { const n = Math.max(2, Math.round(o.dur * FPS)), T = Math.min(o.dur, o.stop ?? o.dur), amt = o.amt ?? Math.min(0.7, 2.6 * FLOW3.push[o.energy ?? "normal"] * T + 0.1), aim = o.from ?? k.look, ks = Array.from({ length: n }, (_, i) => { const u = clamp01(i / FPS / T), e = 1 - (1 - u) * (1 - u) * (1 + 0.5 * u), z = amt * (1 - e), q = 1 - Math.exp(-z); return { ...k, pos: mix(k.pos, aim, q), look: mix(k.look, aim, q) }; }); return bake(ks); },
  /** sideways drift around the person: the camera slides, the look point stays on them, so the background moves behind them (parallax). dir +1 = to the right */
  drift: (k: CamKey, o: L & { dir?: 1 | -1; push?: number }): CamTrack => { const v = FLOW3.drift[o.energy ?? "calm"] * 2.2 * (o.dir ?? 1), a = asp(o.port), D = len(sub(k.look, k.pos)), W = 2 * D * Math.tan(rad(k.fov / 2)) * a, r = rightOf(k), half = o.dur / 2; return calm(k, o, (q) => { const x = v * (q - half) * W, p = add(k.pos, r, x), z = (o.push ?? 0.35) * FLOW3.push.calm * q, l = add(k.look, r, x * 0.12); return { ...k, pos: mix(p, l, 1 - Math.exp(-z)), look: l }; }); },
  /** one slow way from framing `a` to framing `b` inside a long shot: soft start, soft landing, the whole sentence long (t0 to t1 in seconds, default nearly the whole shot). For the slow approach to a face or a detail */
  travel: (a: CamKey, b: CamKey, o: L & { t0?: number; t1?: number }): CamTrack => { const n = Math.max(2, Math.round(o.dur * FPS)), t0 = o.t0 ?? 0, t1 = o.t1 ?? o.dur, v = FLOW3.push.calm / FPS; return bake(Array.from({ length: n }, (_, i) => { const u = clamp01((i / FPS - t0) / Math.max(0.1, t1 - t0)); return shiftCam(between(a, b, u * u * u * (10 + u * (6 * u - 15))), 0, 0, v * Math.max(0, i - t1 * FPS), asp(o.port)); })); },
  /** locked on purpose: the deadpan look, the number to read, the second after bad news. No breathing either (0.4 to 1.4 s, then something moves again) */
  hold: (k: CamKey): CamTrack => ({ a: k, b: k, ease: "linear", shake: [{ kind: "living", amp: 0 }] }),
  /** follow a moving person or thing with soft damping: they lead, the camera comes after, catches up, and glides to rest after they have stopped.
   *  `at(t)` = position of the subject (pathOf3(actor.path) or your own), k = the framing for the subject at t = 0. lead = room in front of the runner in picture widths */
  follow: (k: CamKey, at: (t: number) => V3, o: L & { lead?: number; soft?: number; lift?: number }): CamTrack => { const n = Math.max(2, Math.round(o.dur * FPS)), a = asp(o.port), w = 6.5 / (o.soft ?? 1), H = 1 / 240, v = (t: number): V3 => { const p = at(t - 0.03), q = at(t + 0.03); return [(q[0] - p[0]) / 0.06, (q[1] - p[1]) / 0.06, (q[2] - p[2]) / 0.06]; }, p0 = at(0), v0 = v(0.02), D = len(sub(k.look, k.pos)), W = 2 * D * Math.tan(rad(k.fov / 2)) * a, top = Math.max(0.3, ...Array.from({ length: 24 }, (_, i) => len(v((i / 23) * o.dur))));
    const FF = 0.62, lag = (2 * (1 - FF)) / w; let c: V3 = [p0[0] - v0[0] * lag, p0[1], p0[2] - v0[2] * lag], cv: V3 = [...v0], la: V3 = [0, 0, 0]; const L0 = (o.lead ?? 0.1) * W, ks: CamKey[] = [], r = rightOf(k); // the shot starts on the move when the subject does: no jerk on the first frame
    const want = (t: number): V3 => { const q = v(t); return [(q[0] / top) * L0 * Math.abs(r[0]), 0, (q[2] / top) * L0 * Math.abs(r[2])]; }; la = want(0.02);
    for (let i = 0; i < n; i++) { const d: V3 = [c[0] - p0[0] + la[0], (c[1] - p0[1]) * (o.lift ?? 0.35), c[2] - p0[2] + la[2]]; ks.push({ ...k, pos: add(k.pos, d), look: add(k.look, d) });
      for (let s = 0; s < 8; s++) { const t = i / FPS + s * H, T = at(t), V = v(t), Q = want(t); for (const j of [0, 1, 2] as const) { cv[j] += (w * w * (T[j] - c[j]) + 2 * w * (FF * V[j] - cv[j])) * H; c[j] += cv[j] * H; la[j] += (Q[j] - la[j]) * (1 - Math.exp(-3.2 * H)); } } }
    const home = ks[0], kept = ks.map((q) => { const u = clampCam(o.set, home, (m) => ({ ...q, pos: mix(home.pos, q.pos, m), look: mix(home.look, q.look, m) }), a); return u; }), R = 9, low = kept.map((_, i) => Math.min(...kept.slice(Math.max(0, i - R), i + R + 1)));
    if (Math.min(...kept) < 1) ks.forEach((q, i) => { const w = low.slice(Math.max(0, i - R), i + R + 1), m = w.reduce((s, x) => s + x, 0) / w.length; ks[i] = { ...q, pos: mix(home.pos, q.pos, m), look: mix(home.look, q.look, m) }; }); // the camera lands softly before the set ends, the person walks out of the picture
    return bake(ks, { steady: true }); },
};
/** position over time of an actor / item path, for live3.follow */
export const pathOf3 = (path: { t: number; p: V3; ease?: string }[]) => (t: number): V3 => { if (path.length === 1 || t <= path[0].t) return path[0].p; let i = 0; for (let j = 0; j < path.length; j++) if (t >= path[j].t) i = j; if (i >= path.length - 1) return path[path.length - 1].p; const a = path[i], b = path[i + 1], u = clamp01((t - a.t) / Math.max(1e-3, b.t - a.t)), e = a.ease === "out" ? 1 - (1 - u) * (1 - u) : a.ease === "in" ? u * u : a.ease === "inout" ? smooth(u) : u; return mix(a.p, b.p, e); };

// ---------- swift moves inside a shot ----------
/** camera between two framings on a round way: distance and lens in log steps, direction on an arc, look point straight */
export const between = (a: CamKey, b: CamKey, u: number): CamKey => { const va = sub(a.pos, a.look), vb = sub(b.pos, b.look), Da = len(va), Db = len(vb), ya = Math.atan2(va[0], va[2]); let dy = Math.atan2(vb[0], vb[2]) - ya; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const pa = Math.asin(va[1] / Da), pb = Math.asin(vb[1] / Db), y = ya + dy * u, p = lerp(pa, pb, u), D = Math.exp(lerp(Math.log(Da), Math.log(Db), u)), look = mix(a.look, b.look, u), t = Math.exp(lerp(Math.log(Math.tan(rad(a.fov / 2))), Math.log(Math.tan(rad(b.fov / 2))), u)), roll = lerp(a.roll ?? 0, b.roll ?? 0, u);
  return { pos: [look[0] + Math.sin(y) * Math.cos(p) * D, look[1] + Math.sin(p) * D, look[2] + Math.cos(y) * Math.cos(p) * D], look, fov: (Math.atan(t) * 360) / Math.PI, ...(roll ? { roll } : {}) }; };
const wayOf = (a: CamKey, b: CamKey, A: number) => { let s = 0; for (let i = 0; i < 12; i++) s += edgeSpeed(between(a, b, i / 12), between(a, b, (i + 1) / 12), A); return s; };
export const swift3 = {
  /** fly from framing `a` to framing `b` at time t (s), then rest on b with a slow push. Face to prop, detail to wide; only where nobody speaks */
  flight: (a: CamKey, b: CamKey, o: L & { t: number; frames?: number; smear?: number }): CamTrack => { const A = asp(o.port), n = Math.max(2, Math.round(o.dur * FPS)), f = o.frames ?? swiftFrames(wayOf(a, b, A), o.energy), i0 = Math.round(o.t * FPS), before = FLOW3.push.calm / FPS, ks = Array.from({ length: n }, (_, i) => { const u = swiftEase((i - i0) / f), q = between(a, b, u), z = before * (i < i0 ? i : i0 + Math.max(0, i - i0 - f)); return shiftCam(q, 0, 0, z, A); }); return bake(ks, { smear: [{ t0: i0 / FPS, t1: (i0 + f) / FPS, k: o.smear ?? 0.5 }] }); },
  /** punch-in on a point at time t: 16 frames, lands softly, then holds still for the laugh. amt 0.3 = a third closer */
  snap: (k: CamKey, o: L & { t: number; at?: V3; amt?: number; frames?: number; smear?: number }): CamTrack => { const n = Math.max(2, Math.round(o.dur * FPS)), f = o.frames ?? Math.round(16 * E[o.energy ?? "normal"]), i0 = Math.round(o.t * FPS), aim = o.at ?? k.look, m = o.amt ?? 0.3, ks = Array.from({ length: n }, (_, i) => { const x = clamp01((i - i0) / f), u = m * (1 - Math.pow(1 - x, 3)) * (x > 0 ? 1 : 0), z = Math.min(i, i0) * (FLOW3.push.calm / FPS); return shiftCam({ ...k, pos: mix(k.pos, aim, u), look: mix(k.look, aim, Math.min(1, u * 1.6)) }, 0, 0, z, asp(o.port)); }); return bake(ks, { smear: [{ t0: i0 / FPS, t1: (i0 + f) / FPS, k: o.smear ?? 0.5 }] }); },
};

// ---------- joins over a cut ----------
export type Join3 = { by: "cut" | "glide" | "whip" | "through" | "crash" | "motion" | "wipe" | "melt" | "bleed";
  dir?: Dir3;                                        // way the CAMERA goes (glide, whip, motion, wipe, bleed). Default = the way the first shot is already moving
  at?: V3; at9?: V3;                                 // through, crash: the world point flown at (an eye, a door, a window, a screen). at9 = other point in 9:16
  near?: number;                                     // through: how close it ends (m, default 0.16, never under 0.12): at 0.3 m the picture is 0.4 m wide, so the thing fills it
  frames?: [number, number];                         // frames before and after the cut (default by kind and energy)
  power?: number;                                    // 1 = measured speed
  energy?: Energy3; turn?: number;                   // turn: share of a sideways move done by turning the camera (default 0.8)
  what?: "pillar" | "wall" | "door" | "person";      // wipe: what passes the lens
  col?: string; mix?: number };                      // mix: frames the two pictures blend (melt 16, glide 12, through 9, whip 3, the others 0 = hard cut)
const DIR: Record<Dir3, V3> = { right: [1, 0, 0], left: [-1, 0, 0], up: [0, 1, 0], down: [0, -1, 0], in: [0, 0, 1], out: [0, 0, -1] };
export const MIX3: Record<Join3["by"], number> = { cut: 0, glide: 12, whip: 3, through: 9, crash: 0, motion: 0, wipe: 0, melt: 16, bleed: 0 };
/** displacement of a camera that speeds up to v on its last frame (n frames, power p) and of one that starts at v and lands after m frames (power q) */
const speedUp = (i: number, n: number, p = 2) => (i <= 0 ? 0 : (n * Math.pow(i / n, p + 1)) / (p + 1)), landing = (i: number, m: number, q = 2.6) => (i >= m ? 0 : (-m * Math.pow(1 - i / m, q + 1)) / (q + 1));

/** both halves of one join for one format. A = frames of the first shot (length nA, plus `tail` more for the blend), B = frames of the second */
export const joinCams = (A: CamTrack, nA: number, setA: string | undefined, B: CamTrack, nB: number, setB: string | undefined, j: Join3, port = false): { A: CamTrack; B: CamTrack; tail: number } => {
  const a = asp(port), tail = j.mix ?? MIX3[j.by], pw = j.power ?? 1, en = E[j.energy ?? "normal"], N = nA + tail, SA = samples(A, nA), last = SA[nA - 1], prev = SA[Math.max(0, nA - 2)], d0 = nA > 1 ? stepOf(prev, last, a) : { x: 0, y: 0, z: 0 };
  for (let i = nA; i < N; i++) { const q = i - nA + 1; SA.push(shiftCam(last, d0.x * q, d0.y * q, d0.z * q, a, 1)); } // the first shot goes on as it was going
  const SB = samples(B, nB); let smA: CamTrack["smear"] = A.smear ? [...A.smear] : [], smB: CamTrack["smear"] = B.smear ? [...B.smear] : []; const cut = nA / FPS;
  const done = (oA: number, iB: number, k: number) => { if (k > 0) { smA = [...smA!, { t0: cut - oA / FPS, t1: cut + 1, k }]; smB = [...smB!, { t0: 0, t1: iB / FPS, k }]; } const keep = (t: CamTrack) => ({ shake: t.shake, ...(t.steady ? { steady: true } : {}) }), rA: [number, number] = [A.rest?.[0] ?? 0, Math.max(0.05, cut - oA / FPS)], rB: [number, number] = [Math.min(iB, nB - 2) / FPS, B.rest?.[1] ?? 99]; return { A: bake(SA, { ...keep(A), ...(smA!.length ? { smear: smA } : {}), rest: rA }), B: bake(SB, { ...keep(B), ...(smB!.length ? { smear: smB } : {}), rest: rB }), tail }; };
  if (j.by === "cut") return done(0, 0, 0); if (j.by === "melt") return done(0, 0, 0);
  if (j.by === "through") { // exponential flight at the point: fast start, then the same factor every frame, then the next shot opens up while the push goes on
    const P = (port ? j.at9 : undefined) ?? j.at ?? last.look, n0 = Math.min(nA - 2, j.frames?.[0] ?? 0) || 0, near = Math.max(0.12, j.near ?? 0.16), from = SA[Math.max(0, nA - 1 - (n0 || 34))], D = len(sub(P, from.pos)), way = Math.log(Math.max(1.2, D / near)), n = Math.min(nA - 2, n0 || Math.round(Math.max(24, Math.min(44, way * 11)) * en)), i0 = nA - 1 - n, S = SA[i0], v = way / (n * 0.72 + tail), g = (i: number) => { const u = i / n, c = 0.56; return u < c ? (v * n * u * u) / (2 * c) : v * n * (u - c / 2); };
    for (let i = i0 + 1; i < N; i++) { const z = Math.min(g(i - i0), way), u = 1 - Math.exp(-z), s = smooth(Math.min(1, ((i - i0) / n) * 1.5)); SA[i] = { ...S, pos: mix(S.pos, P, u), look: mix(S.look, P, Math.max(u, s)) }; }
    const m = j.frames?.[1] ?? Math.round(28 * en), vb = Math.min(0.04, v) * pw, home = SB[Math.min(nB - 1, m)], lim = clampCam(setB, home, (q) => shiftCam(SB[0], 0, 0, q * vb * landing(0, m), a), a); for (let i = 0; i < Math.min(m, nB); i++) SB[i] = shiftCam(SB[i], 0, 0, lim * vb * landing(i, m), a); return done(n, m, 0.6); }
  const kind = FLOW3[j.by], soft = j.by === "bleed" ? 1 : en, k = Math.hypot(d0.x, d0.y / a, d0.z), own: V3 = k > 0.0012 ? [d0.x / k, d0.y / k, d0.z / k] : DIR.in, dir = j.by === "crash" ? DIR.in : j.dir ? DIR[j.dir] : own, vert = Math.abs(dir[1]) > 0.5;
  const n = Math.min(nA - 2, j.frames?.[0] ?? Math.round(kind.out * soft)), m = Math.min(nB - 2, j.frames?.[1] ?? Math.round(kind.in * soft)), v = kind.v * pw * (vert && j.by === "whip" ? 1.15 : 1), turn = j.turn ?? (j.by === "wipe" ? 0.15 : j.by === "whip" ? 0.8 : 0.55), P = (port ? j.at9 : undefined) ?? j.at;
  const mA = (i: number, u: number) => { const q = shiftCam(SA[i], dir[0] * u, dir[1] * u, dir[2] * u, a, turn); return P && dir[2] > 0 ? { ...q, pos: mix(SA[i].pos, P, 1 - Math.exp(-u)), look: mix(SA[i].look, P, Math.min(1, 1.5 * (1 - Math.exp(-u)))) } : q; }, mB = (i: number, u: number) => shiftCam(SB[i], dir[0] * u, dir[1] * u, dir[2] * u, a, turn);
  // the set must fill the picture on every frame of the move: first a shorter move at the same speed, then a slower one
  const fits = (nn: number, mm: number, vv: number) => { const okA = [1, 0.75, 0.5, 0.25].every((q) => { const i = Math.round(nA - 1 - nn + nn * q); return holes(setA, mA(i, vv * speedUp(i - (nA - 1 - nn), nn)), a) <= holes(setA, SA[i], a) + 0.001; }) && (!tail || holes(setA, shiftCam(mA(nA - 1, vv * speedUp(nn, nn)), dir[0] * vv * tail, dir[1] * vv * tail, dir[2] * vv * tail, a, turn), a) <= holes(setA, SA[nA - 1], a) + 0.001), okB = [0, 0.15, 0.35].every((q) => { const i = Math.round(mm * q); return holes(setB, mB(i, vv * landing(i, mm)), a) <= holes(setB, SB[i], a) + 0.001; }); return [okA, okB]; };
  let na = n, mb = m, va = v; for (let g = 0; g < 24; g++) { va = Math.min(va, 0.036 * na); // a short run-up means a lower top speed, never a jerk
    const [x, y] = fits(na, mb, va); if (x && y) break; if (!x && na > 4) na--; else if (!y && mb > 6) mb--; else va *= 0.86; if (g === 23) va = 0; }
  for (let i = nA - na; i < nA; i++) SA[i] = mA(i, va * speedUp(i - (nA - 1 - na), na)); const e = SA[nA - 1]; for (let i = nA; i < N; i++) SA[i] = shiftCam(e, dir[0] * va * (i - nA + 1), dir[1] * va * (i - nA + 1), dir[2] * va * (i - nA + 1), a, turn);
  for (let i = 0; i < Math.min(mb, nB); i++) SB[i] = mB(i, va * landing(i, mb)); return done(na, mb, j.by === "bleed" ? 0 : j.by === "whip" ? 0.9 : j.by === "glide" ? 0.5 : 0.6); };

/** put joins on a shot list. Keys = id of the shot AFTER the cut. Returns new beats: cam and cam9 of both shots, the blend, the thing that passes the lens. Beats without a join stay the very same objects */
export const flow3 = (beats: Beat[], joins: Record<string, Join3>): Beat[] => { const out = [...beats];
  for (const [id, j] of Object.entries(joins)) { const i = out.findIndex((b) => b.id === id); if (i < 1) throw new Error(`flow3: there is no cut before a shot "${id}"`); let A = out[i - 1], B = out[i]; if (A.play || B.play) throw new Error(`flow3: "${id}" plays footage at another speed, use a plain cut`); let tail = 0;
    for (const key of ["cam", "cam9"] as const) { const a = A[key], b = B[key]; if (!a || !b) continue; const q = joinCams(a, A.dur, A.set, b, B.dur, B.set, j, key === "cam9"); A = { ...A, [key]: q.A }; B = { ...B, [key]: q.B }; tail = q.tail; }
    if (tail) { A = { ...A, tail }; B = { ...B, transition: { ...B.transition, in: "melt", frames: tail } }; }
    if (j.by === "wipe") { const s = j.dir === "left" ? -1 : 1, seed = Math.round(hash(i + 3) * 99), T = FLOW3.passFrames * E[j.energy ?? "normal"], it = { kind: "passby3", what: j.what ?? "pillar", dir: s, col: j.col, seed }; A = { ...A, items: [...(A.items ?? []), { ...it, tc: A.dur / FPS, frames: T }] }; B = { ...B, items: [...(B.items ?? []), { ...it, tc: 0, frames: T }] }; }
    out[i - 1] = A; out[i] = B; }
  return out; };

// ---------- where the change of scene goes ----------
/** the pause of the voice nearest to t: { from, to } = last word ends, next word starts, cut = the frame to cut on. The camera speeds up before the cut and lands after it, so the cut lies a little before the middle.
 *  words = the whole film's words (wordsOf). Only pauses of at least `min` seconds count: shorter ones are breaths inside a sentence */
export const pause3 = (words: { t0: number; t1: number }[], t: number, min = 0.35): { from: number; to: number; cut: number } => { let best = { from: t, to: t, cut: t }, d = 1e9; for (let i = 0; i + 1 < words.length; i++) { const a = words[i].t1, b = words[i + 1].t0, m = (a + b) / 2; if (b - a >= min && Math.abs(m - t) < d) { d = Math.abs(m - t); best = { from: a, to: b, cut: Math.round((a + 0.45 * (b - a)) * FPS) / FPS }; } } return best; };
