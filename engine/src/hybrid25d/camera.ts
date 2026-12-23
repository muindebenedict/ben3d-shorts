// Hybrid25D v2 camera grammar: framing helpers + a move catalogue that all return plain CamTrack data (JSON-friendly,
// pure), so a Beat stays a manifest. Numbers come from the v2 reference audit (rules/HYBRID-25D-V2-AUDIT.md): short shots
// (median ~1.7 s), a moving camera in roughly half the frames, wide lenses for low/high angles, dutch tilts on comedy
// beats, snap punch-ins, impact shakes on landings. No extra WebGL passes or lights: it is only where the camera is.
import type { CamKey, CamTrack, CamShake, Ease, V3 } from "./runtime";
import { WORLD_FIG_H } from "./metrics";

export type ShotSize = "ecu" | "cu" | "mcu" | "ms" | "mls" | "ls" | "els";
export type Angle = "eye" | "low" | "worm" | "high" | "top";
export type Lens = "tele" | "normal" | "wide" | "ultra";
// visible frame height (in figure heights) and the look height (fraction of the figure) per shot size
export const SIZE: Record<ShotSize, { cover: number; look: number }> = {
  ecu: { cover: 0.2, look: 0.86 }, cu: { cover: 0.42, look: 0.83 }, mcu: { cover: 0.62, look: 0.76 }, ms: { cover: 0.95, look: 0.68 },
  mls: { cover: 1.35, look: 0.58 }, ls: { cover: 2.0, look: 0.5 }, els: { cover: 5.5, look: 0.45 },
};
// vertical fov (deg) per lens; portrait gets a wider vertical fov for the same horizontal feel
export const LENS: Record<Lens, { land: number; port: number }> = { tele: { land: 24, port: 34 }, normal: { land: 38, port: 52 }, wide: { land: 58, port: 72 }, ultra: { land: 78, port: 92 } };
// camera pitch (deg, + = looking down) + look-point bias (figure heights) per angle. v2.1: pitch-based placement keeps the
// lens-to-subject distance exact for every angle (v2.0 clamped the camera height, which collapsed high angles to top-down)
const ANGLE: Record<Angle, { pitch: number; dy: number }> = { eye: { pitch: 2, dy: 0 }, low: { pitch: -13, dy: 0.08 }, worm: { pitch: -27, dy: 0.16 }, high: { pitch: 30, dy: -0.06 }, top: { pitch: 82, dy: -0.2 } };

export type FrameOpts = { size?: ShotSize; angle?: Angle; lens?: Lens; yaw?: number; port?: boolean; scale?: number; roll?: number; side?: number };
/** Frame a subject standing at `at` (feet point). size = vertical coverage (same in both formats: portrait just shows
 *  less side room), yaw = degrees around the subject from +z (camera side), side = screen offset of the subject (figure
 *  heights, + = subject drifts left, room on the right: lead room / looking room). */
export const frame = (at: V3, o: FrameOpts = {}): CamKey => {
  const size = SIZE[o.size ?? "ms"], ang = ANGLE[o.angle ?? "eye"], lens = LENS[o.lens ?? (o.angle === "worm" || o.angle === "top" ? "wide" : "normal")];
  const H = WORLD_FIG_H * (o.scale ?? 1), fov = o.port ? lens.port : lens.land, yaw = ((o.yaw ?? 0) * Math.PI) / 180, pr = (ang.pitch * Math.PI) / 180;
  const dist = (size.cover * H * (o.port ? 1.3 : 1)) / 2 / Math.tan(((fov * Math.PI) / 180) / 2);
  const look: V3 = [at[0], at[1] + (size.look + ang.dy) * H, at[2]];
  const hy = Math.max(at[1] + 0.12, look[1] + dist * Math.sin(pr)), flat = dist * Math.cos(pr);
  const sx = Math.cos(yaw), sz = Math.sin(yaw), off = (o.side ?? 0) * H;
  return { pos: [at[0] + Math.sin(yaw) * flat + sx * off, hy, at[2] + Math.cos(yaw) * flat - sz * off], look: [look[0] + sx * off, look[1], look[2] - sz * off], fov, roll: o.roll ? (o.roll * Math.PI) / 180 : undefined };
};
// named framings used by the reference grammar
export const lowHero = (at: V3, o: FrameOpts = {}) => frame(at, { size: "mls", angle: "low", lens: "wide", yaw: 25, ...o });
export const highWide = (at: V3, o: FrameOpts = {}) => frame(at, { size: "ls", angle: "high", lens: "wide", yaw: -30, ...o });
export const closeup = (at: V3, o: FrameOpts = {}) => frame(at, { size: "cu", angle: "eye", lens: "normal", ...o });
export const topDown = (at: V3, o: FrameOpts = {}) => frame(at, { size: "ls", angle: "top", lens: "wide", ...o });
/** over-the-shoulder: camera behind `from` (feet) looking at `to` (feet), near shoulder in frame. */
export const ots = (from: V3, to: V3, o: { port?: boolean; scale?: number; shoulder?: 1 | -1; lens?: Lens } = {}): CamKey => {
  const H = WORLD_FIG_H * (o.scale ?? 1), dx = to[0] - from[0], dz = to[2] - from[2], d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, sh = (o.shoulder ?? 1) * 0.32;
  const lens = LENS[o.lens ?? "normal"];
  return { pos: [from[0] - ux * 0.75 - uz * sh, from[1] + H * 0.9, from[2] - uz * 0.75 + ux * sh], look: [to[0], to[1] + H * 0.78, to[2]], fov: o.port ? lens.port : lens.land };
};

// ---------- moves (CamKey -> CamTrack) ----------
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const rotY = (v: V3, r: number): V3 => [v[0] * Math.cos(r) + v[2] * Math.sin(r), v[1], -v[0] * Math.sin(r) + v[2] * Math.cos(r)];
export const staticCam = (k: CamKey, shake?: CamShake[]): CamTrack => ({ a: k, b: k, shake });
/** push toward the look point by `amt` (0..1 of the distance). Reference push-ins are slow and eased (inout). */
export const dollyIn = (k: CamKey, amt = 0.25, ease: Ease = "inout"): CamTrack => ({ a: k, b: { ...k, pos: add(k.pos, sub(k.look, k.pos), amt) }, ease });
export const pullBack = (k: CamKey, amt = 0.35, ease: Ease = "out"): CamTrack => ({ a: k, b: { ...k, pos: add(k.pos, sub(k.look, k.pos), -amt) }, ease });
/** follow a moving subject: camera keeps its offset to the subject path (linear = constant speed, no drift out of frame) */
export const trackFollow = (k: CamKey, path: { t: number; p: V3 }[]): CamTrack => {
  const o = sub(k.pos, path[0].p), l = sub(k.look, path[0].p), at = (q: V3): CamKey => ({ ...k, pos: add(q, o), look: add(q, l) });
  const keys = path.slice(1, -1).map((pk) => ({ t: pk.t, k: at(pk.p), ease: "linear" as Ease }));
  const last = path[path.length - 1]; // the camera arrives with the subject, then holds (no drift past the stop)
  return { a: at(path[0].p), b: at(last.p), ease: "linear", keys: [...keys, { t: last.t, k: at(last.p), ease: "linear" as Ease }] };
};
/** pan (deg, + = to the right) / tilt (deg, + = up) about the camera position */
export const pan = (k: CamKey, deg: number, ease: Ease = "inout"): CamTrack => ({ a: k, b: { ...k, look: add(k.pos, rotY(sub(k.look, k.pos), (-deg * Math.PI) / 180)) }, ease });
export const tilt = (k: CamKey, deg: number, ease: Ease = "inout"): CamTrack => {
  const v = sub(k.look, k.pos), h = Math.hypot(v[0], v[2]), a = Math.atan2(v[1], h) + (deg * Math.PI) / 180, L = Math.hypot(h, v[1]);
  return { a: k, b: { ...k, look: [k.pos[0] + (v[0] / h) * Math.cos(a) * L, k.pos[1] + Math.sin(a) * L, k.pos[2] + (v[2] / h) * Math.cos(a) * L] }, ease };
};
/** orbit around the look point by `deg` over `dur` s (n keys on the arc so the path is round, not a chord) */
export const orbitArc = (k: CamKey, deg: number, dur: number, n = 6): CamTrack => {
  const v = sub(k.pos, k.look), key = (u: number): CamKey => ({ ...k, pos: add(k.look, rotY(v, ((deg * Math.PI) / 180) * u)) });
  const sm = (u: number) => u * u * (3 - 2 * u); // eased angle, linear keys between: smooth start + stop
  return { a: key(0), b: key(1), ease: "linear", keys: Array.from({ length: n - 1 }, (_, i) => ({ t: ((i + 1) / n) * dur, k: key(sm((i + 1) / n)), ease: "linear" as Ease })) };
};
/** whip pan OUT at the end of a shot (last `frames` frames, yaw `deg`), for a whip transition into the next beat */
export const whipOut = (base: CamTrack, dur: number, deg = 70, frames = 5): CamTrack => {
  const t0 = dur - frames / 30, end = base.b, k1: CamKey = { ...end, look: add(end.pos, rotY(sub(end.look, end.pos), (-deg * Math.PI) / 180)) };
  return { ...base, keys: [...(base.keys ?? []).filter((x) => x.t < t0), { t: t0, k: end, ease: "in" }], b: k1 };
};
/** whip IN: the shot starts mid-whip (yawed `deg`) and snaps onto the framing in `frames` frames */
export const whipIn = (k: CamKey, deg = -70, frames = 5, after?: CamTrack): CamTrack => {
  const k0: CamKey = { ...k, look: add(k.pos, rotY(sub(k.look, k.pos), (-deg * Math.PI) / 180)) };
  return { a: k0, ease: "out", keys: [{ t: frames / 30, k, ease: after?.ease ?? "inout" }, ...(after?.keys ?? [])], b: after?.b ?? k };
};
/** snap punch-in at time t: fov narrows by `amt` (fraction) over `frames` frames with a snap ease, then holds */
export const punchIn = (k: CamKey, t: number, amt = 0.35, frames = 4): CamTrack => {
  const k1: CamKey = { ...k, fov: k.fov * (1 - amt) };
  return { a: k, ease: "linear", keys: [{ t, k, ease: "snap" }, { t: t + frames / 30, k: k1, ease: "linear" }], b: k1 };
};
export const dutch = (k: CamKey, deg: number): CamKey => ({ ...k, roll: (deg * Math.PI) / 180 });
export const handheld = (amp = 0.012, freq = 0.7, seed = 1): CamShake => ({ kind: "handheld", amp, freq, seed });
export const impactShake = (t0: number, amp = 0.05, freq = 17): CamShake => ({ kind: "impact", t0, amp, freq });
export const withShake = (c: CamTrack, ...s: CamShake[]): CamTrack => ({ ...c, shake: [...(c.shake ?? []), ...s] });
/** the living camera of fluid videos: a held shot breathes at half a percent of the picture, a moving one at a third of that. A shot with its own handheld shake keeps that one */
export const livingCam = (c: CamTrack, k: number | false = 1, seed = 1): CamTrack => { if (!k || c.shake?.some((s) => s.kind !== "impact")) return c; const ks = [c.a, ...(c.keys ?? []).map((x) => x.k), c.b], go = Math.max(...ks.map((q) => Math.hypot(q.pos[0] - c.a.pos[0], q.pos[1] - c.a.pos[1], q.pos[2] - c.a.pos[2]))) / (Math.hypot(c.a.look[0] - c.a.pos[0], c.a.look[1] - c.a.pos[1], c.a.look[2] - c.a.pos[2]) || 1); return { ...c, shake: [...(c.shake ?? []), { kind: "living", amp: (0.0052 - 0.0034 * Math.max(0, Math.min(1, (go - 0.12) / 0.4))) * k, seed: 1 + (seed % 97) }] }; };
/** match cut: the next shot starts with the subject at the same screen spot (same look-relative offset, new subject point) */
export const matchFrom = (prevEnd: CamKey, prevSubject: V3, nextSubject: V3): CamKey => {
  const d = sub(nextSubject, prevSubject); return { ...prevEnd, pos: add(prevEnd.pos, d), look: add(prevEnd.look, d) };
};

// ---------- cut pacing defaults (measured, see the audit) ----------
export const PACING = {
  shotMedianS: 1.7, shotMinS: 0.4, establishS: 3.2, reactionS: 0.9,   // reaction inserts are short and come right after the line
  cutsPerMinDialogue: 30, cutsPerMinAction: 42,
  cameraMovingShare: 0.5,                                              // ~half of all frames have a moving camera
};
/** split a line of `dur` seconds into shot lengths around the measured median (deterministic, never under shotMinS) */
export const cutPlan = (dur: number, kind: "dialogue" | "action" = "dialogue", seed = 1): number[] => {
  const med = kind === "action" ? 60 / PACING.cutsPerMinAction : 60 / PACING.cutsPerMinDialogue, out: number[] = []; let left = dur, i = 0;
  while (left > 0.01) { const h = Math.sin((seed + i) * 127.1) * 43758.5453, r = h - Math.floor(h), d = Math.max(PACING.shotMinS, med * (0.6 + 0.8 * r));
    if (left - d < PACING.shotMinS) { out.push(left); break; } out.push(d); left -= d; i++; }
  return out;
};
