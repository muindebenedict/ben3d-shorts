// Look v2 acting: a pose-key timeline where every part of the face and body has its own speed and its own bounce, so one key never moves everything at once.
// Runs only on an actor with `act2` in a video with lookV2.acting (Stage). It lies on top of the resolved pose (performance.ts, fluid3.ts) and in front of the pins:
// hands on a wheel or a rail are solved after it and stay where they are. Pure function of (track, t).
import type { ActorState } from "../performance";
import type { ArmPose, P2, Pose2D } from "../rig2d";
import type { Brow, FaceState } from "../face2d";
import { EXPR, face } from "../face2d";
import type { MouthP } from "../face3";
import { mixMouth } from "../face3";
import { hash, lerp } from "../motion";
import { blink2, dartAt, ease2, HEAD_POP, popAt, settle2, softBlink, step2 } from "./motion2";
import type { Ease2 } from "./motion2";
import { isBall, morphEyes, morphMouth } from "./face2";

export type Mood2 = "calm" | "happy" | "angry" | "shout" | "worried";
export type Key2 = { t: number; dur?: number /* s for the body, default 0.3 */; ease?: Ease2; settle?: number /* strength of the ringing after the arrival, default 0.06 */;
  gaze?: P2; expr?: string /* eyes, brows and mouth of EXPR, each at its own speed */; brows?: [Brow, Brow]; mouth?: MouthP;
  yaw?: number /* head turn on screen, -1 left profile .. 1 right profile */; body?: number /* body turn, default 55 % of the head */; tilt?: number; dy?: number; lean?: number /* tilt, lean: rad added to the pose; dy: figure heights */;
  near?: P2; far?: P2 /* hand moved by this much (figure heights) */; grow?: number; toward?: number /* near hand comes towards the camera: how much bigger, and how many metres (needs card.reach) */ };
export type Act2 = { keys: Key2[];
  talk?: { t0: number; t1: number; mood?: Mood2 }[];         // mouth shapes without words (background people, drafts). With a voice use `speech`
  scream?: { t0: number; t1: number; k?: number }[];         // jaw-drop scream: everything on the face trembles
  shake?: { t0: number; t1: number; k?: number }[];          // the head shakes, gripping hands tremble (k = degrees)
  blinks?: number[]; pop?: { t: number; k?: number }[]; dart?: { t: number; to: P2 }[];
  idle?: number /* life while nothing happens, default 1 (0.4 with fluid) */; lock?: boolean /* free hands stay where they are in the world while the body leans */ };

/** share of the key's time a part needs, and how much it rings after it has arrived */
export const PART2 = { gaze: [0.5, 1.6], eyes: [0.55, 0.3], mouth: [0.6, 0.6], brows: [0.75, 2.6], head: [0.85, 1], body: [1, 1] } as const;
export const HEAD_WAIT = 2 / 30, BLINK_EVERY = 3.1, BODY_OF_HEAD = 0.55, TALK_RATE = 8.5, HAIR_LAG = 0.07;
type Part = keyof typeof PART2;
const DEG = Math.PI / 180, lim = (x: number, a: number) => Math.max(-a, Math.min(a, x));
const seedOf = (id: string) => { let h = 11; for (const ch of id) h = (h * 33 + ch.charCodeAt(0)) % 9967; return h; };

/** progress of one key for one part at time t: 0 before it starts, 1 (plus the ring) after it has landed */
const go = (k: Key2, part: Part, t: number, wait: number) => { const d = (k.dur ?? 0.3) * PART2[part][0], t0 = k.t + wait; return ease2(k.ease, (t - t0) / Math.max(1e-3, d)) * settle2(t - t0 - d, PART2[part][1], k.settle); };
/** a number that travels from key to key; a key that comes early starts from wherever the last one has got to */
export const track2 = (keys: Key2[], part: Part, get: (k: Key2) => number | undefined, base: number, t: number, wait: (k: Key2) => number = () => 0): number => {
  let i = keys.length - 1; for (; i >= 0; i--) if (get(keys[i]) !== undefined && t >= keys[i].t + wait(keys[i])) break; if (i < 0) return base;
  const k = keys[i], from = track2(keys.slice(0, i), part, get, base, k.t + wait(k), wait); return from + (get(k)! - from) * go(k, part, t, wait(k)); };
/** the head starts 2 frames after the eyes whenever a key moves both */
const headWait = (k: Key2) => (k.gaze && k.yaw !== undefined ? HEAD_WAIT : 0);

// ---------- talking without words ----------
const M = (w: number, h: number, lift: number, round = 0, teeth = 0, tongue = 0): MouthP => ({ w, h, lift, round, teeth, tongue });
export const TALK2: Record<Mood2, MouthP[]> = {
  calm: [M(0.23, 0, 0.05), M(0.25, 0.09, 0.03, 0.1, 0.3), M(0.19, 0.17, 0, 0.5, 0, 0.5), M(0.27, 0.12, 0.05, 0, 0.5), M(0.14, 0.12, 0, 0.9)],
  happy: [M(0.29, 0.05, 0.1, 0, 0.3), M(0.31, 0.2, 0.1, 0, 0.6, 0.6), M(0.22, 0.22, 0.05, 0.4, 0.2, 0.7), M(0.33, 0.14, 0.12, 0, 0.8), M(0.17, 0.15, 0.03, 0.85)],
  angry: [M(0.25, 0.04, -0.08), M(0.31, 0.14, -0.09, 0, 0.9), M(0.23, 0.24, -0.06, 0.3, 0.4, 0.5), M(0.33, 0.1, -0.1, 0, 1), M(0.18, 0.18, -0.04, 0.7, 0.2)],
  shout: [M(0.31, 0.3, -0.04, 0.2, 0.6, 0.9), M(0.35, 0.44, -0.03, 0.3, 0.5, 1), M(0.25, 0.38, -0.02, 0.8, 0.2, 1), M(0.36, 0.24, -0.06, 0, 0.9, 0.5), M(0.29, 0.5, -0.02, 0.5, 0.4, 1)],
  worried: [M(0.2, 0, -0.06), M(0.23, 0.08, -0.07, 0, 0.4), M(0.16, 0.13, -0.04, 0.6, 0, 0.3), M(0.25, 0.1, -0.08, 0, 0.6), M(0.13, 0.09, -0.03, 0.9)],
};
/** 8.5 shapes a second in an order that never looks like a loop, each blended in over 0.05 s */
export const talk2 = (t: number, mood: Mood2 = "calm"): MouthP => { const L = TALK2[mood], i = Math.max(0, Math.floor(t * TALK_RATE)), at = (n: number) => L[(n * 7 + (n >> 2)) % L.length], since = t - i / TALK_RATE; return i === 0 || since >= 0.05 ? at(i) : mixMouth(at(i - 1), at(i), since / 0.05); };

// ---------- blinks and idle life ----------
const FEAR = (f: FaceState) => f.eyes === "wide_white";
/** automatic blink, every 3.1 s, everybody at their own moment; never while talking, near a placed blink or with fear eyes */
export const autoBlink = (t: number, seed: number) => { const ph = hash(seed * 0.731) * BLINK_EVERY, u = t + ph, q = u - Math.floor(u / BLINK_EVERY) * BLINK_EVERY; return u < BLINK_EVERY * 0.2 ? 0 : softBlink(q); };
/** restless eyes: a small jump every 0.8 s that takes 0.06 s */
export const restless = (t: number, seed: number): P2 => { const n = Math.floor(t / 0.8), u = step2(0, 0.06, t - n * 0.8), p = (i: number): P2 => [0.18 * (hash(seed + i * 3.7) - 0.5), 0.1 * (hash(seed + i * 5.3 + 40) - 0.5)], a = p(n - 1), b = p(n); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; };
/** one head unit (a head is 200 of them) in figure heights */
const UNIT = 0.31 / 200;

export function staged2(a: Act2, s: ActorState, t: number, id: string, o: { fluid?: boolean; hipToShoulder?: number } = {}): ActorState {
  const K = [...a.keys].sort((x, y) => x.t - y.t), p0 = s.pose, sd = seedOf(id), p: Pose2D = { ...p0, head: { ...p0.head }, follow: { ...p0.follow } }, f0 = p0.face, on = (l?: { t0: number; t1: number; k?: number }[]) => l?.find((q) => t >= q.t0 && t < q.t1), idle = a.idle ?? (o.fluid ? 0.4 : 1);
  // --- head and body turn
  const y0 = p0.facing * (p0.headFlip ? -1 : 1) * (p0.headK ?? p0.bodyK ?? 0), yawAt = (q: number) => track2(K, "head", (k) => k.yaw, y0, q, headWait), tiltAt = (q: number) => track2(K, "head", (k) => k.tilt, 0, q, headWait), yaw = lim(yawAt(t), 1);
  const turned = K.some((k) => (k.yaw !== undefined || k.body !== undefined) && t >= k.t);
  if (turned && !p0.back) { const b0 = p0.facing * (p0.bodyK ?? 0), body = lim(track2(K, "body", (k) => k.body ?? (k.yaw === undefined ? undefined : BODY_OF_HEAD * k.yaw), b0, t), 1), fc = (Math.abs(body) > 0.02 ? Math.sign(body) : Math.abs(yaw) > 0.02 ? Math.sign(yaw) : p0.facing) as 1 | -1;
    p.facing = fc; p.bodyK = Math.abs(body); p.view = p.bodyK < 0.2 ? "front" : p.bodyK < 0.75 ? "three_quarter" : "side_profile"; p.headK = Math.abs(yaw); p.headFlip = Math.abs(yaw) > 0.02 && Math.sign(yaw) !== fc ? true : undefined;
    if (fc !== p0.facing) { p.armNear = p0.armFar; p.armFar = p0.armNear; } } // the arm in front becomes the arm behind
  const tilt = tiltAt(t), lean = track2(K, "body", (k) => k.lean, 0, t), pops = (a.pop ?? []).reduce((v, q) => { const u = t - q.t; return v + (q.k ?? 1) * popAt(u) * (1 - step2(0.35, 0.6, u)); }, 0);
  p.head.tilt += tilt + idle * DEG * (1.1 * Math.sin(2.3 * t + sd) + 0.35 * Math.sin(5.9 * t + sd));
  p.head.dy += track2(K, "head", (k) => k.dy, 0, t, headWait) + 0.31 * HEAD_POP * pops * -1 + idle * UNIT * 1.8 * Math.sin(3.4 * t + sd); // dy + = down
  p.lean += lean + idle * DEG * 0.4 * Math.sin(1.7 * t + sd);
  // --- face: every part at its own speed
  const ex = K.filter((k) => k.expr && t >= k.t), last = ex[ex.length - 1], look: P2 = [track2(K, "gaze", (k) => k.gaze?.[0], f0.look[0], t), track2(K, "gaze", (k) => k.gaze?.[1], f0.look[1], t)]; let f: FaceState = { ...f0 };
  const faceOf = (k: Key2 | undefined): FaceState => (k ? { ...face(EXPR[k.expr!]), look: f0.look, blink: 0, blush: Math.max(f0.blush, EXPR[k.expr!]?.blush ?? 0) } : f0);
  if (last) { const from = faceOf(ex[ex.length - 2]), to = faceOf(last), e = go(last, "eyes", t, 0), m = go(last, "mouth", t, 0), b = go(last, "brows", t, 0), br = (x: Brow, y: Brow): Brow => ({ h: lerp(x.h, y.h, b), tilt: lerp(x.tilt, y.tilt, b), arch: lerp(x.arch, y.arch, b) });
    f = { ...to, ...morphEyes(from, to, e), ...morphMouth(from, to, m), browA: br(from.browA, to.browA), browB: br(from.browB, to.browB), blush: lerp(from.blush, to.blush, Math.min(1, e)), sweat: lerp(from.sweat, to.sweat, Math.min(1, e)), shock: lerp(from.shock, to.shock, Math.min(1, e)), sparkle: to.sparkle }; }
  const bk = (i: 0 | 1, q: keyof Brow) => track2(K, "brows", (k) => k.brows?.[i][q], (i ? f.browB : f.browA)[q], t); if (K.some((k) => k.brows)) { f.browA = { h: bk(0, "h"), tilt: bk(0, "tilt"), arch: bk(0, "arch") }; f.browB = { h: bk(1, "h"), tilt: bk(1, "tilt"), arch: bk(1, "arch") }; }
  const mk = K.filter((k) => k.mouth && t >= k.t), mz = mk[mk.length - 1]; if (mz) { const from = mk.length > 1 ? mk[mk.length - 2].mouth! : f.mouthP ?? { w: 0.23, h: 0, lift: 0.05, round: 0, teeth: 0, tongue: 0 }; f.mouth = "para"; f.mouthP = mixMouth(from, mz.mouth!, go(mz, "mouth", t, 0)); }
  // --- talk cycle, scream
  const tk = a.talk?.find((q) => t >= q.t0 && t < q.t1); if (tk && !s.pose.back) { f.mouth = "para"; f.mouthP = talk2(t - tk.t0, tk.mood); }
  const sc = on(a.scream), n11 = Math.floor(t * 11);
  if (sc) { const k = sc.k ?? 1, m = f.mouthP ?? M(0.31, 0.46, -0.03, 0.45, 0.35, 1); look[0] += 0.12 * k * (hash(sd + n11) - 0.5); look[1] += 0.12 * k * (hash(sd + n11 + 77) - 0.5); f.mouth = "para";
    f.mouthP = { ...m, h: Math.max(0.2, m.h) * (1 + 0.07 * k * Math.sin(40 * t)), w: m.w * (1 + 0.04 * k * Math.sin(27 * t)), lift: m.lift + 0.012 * k * Math.sin(13 * t) }; f.pupil = (f.pupil ?? 0.34) * (1 + 0.09 * k * Math.sin(33 * t) + 0.05 * k * Math.sin(46 * t));
    const j = 0.009 * k; f.browA = { ...f.browA, h: f.browA.h + j * Math.sin(37 * t) }; f.browB = { ...f.browB, h: f.browB.h + j * Math.sin(29 * t) }; }
  // --- eyes: dart, idle jumps, blinks
  for (const d of a.dart ?? []) { const w = dartAt(t - d.t); look[0] = lerp(look[0], d.to[0], w); look[1] = lerp(look[1], d.to[1], w); }
  if (idle) { const r = restless(t, sd); look[0] += r[0] * idle; look[1] += r[1] * idle; } f.look = [lim(look[0], 1), lim(look[1], 1)];
  let bl = 0; for (const b of a.blinks ?? []) bl = Math.max(bl, blink2(t - b));
  const quiet = !!tk || !!sc || FEAR(f) || p0.back || (a.blinks ?? []).some((b) => Math.abs(b - t) < 0.5) || !isBall(f.eyes); if (!quiet) bl = Math.max(bl, o.fluid ? f0.blink : autoBlink(t, sd)); f.blink = FEAR(f) ? 0 : bl; p.face = f;
  // --- raised brows push the hairline up, so the two never cross
  const up = Math.max(f.browA.h, f.browB.h); if (up > 0.045) p.hairUp = Math.min(0.09, (up - 0.045) * 1.6);
  // --- hands: keys, idle, trembling grip; hair late behind the head
  const sh = on(a.shake), L = o.hipToShoulder ?? 0.3, dl = p.lean - p0.lean, hand = (ap: ArmPose, i: 0 | 1): ArmPose => { if (ap.shape === "pocket" || ap.none) return ap; const get = (q: 0 | 1) => track2(K, "body", (k) => (i ? k.far : k.near)?.[q], 0, t); let x = ap.hand[0] + get(0), y = ap.hand[1] + get(1);
    if (a.lock && dl) { const c = Math.cos(dl), z = Math.sin(dl), Y = L + y; [x, y] = [x * c - Y * z, x * z + Y * c - L]; }
    if (sh || sc) { const k = 0.0016 * ((sh?.k ?? 1) + (sc?.k ?? 0)); x += k * Math.sin(61 * t + i); y += k * Math.sin(77 * t + i); } else if (idle) y += idle * UNIT * Math.sin((i ? 2.6 : 2.9) * t + sd); return { ...ap, hand: [x, y] }; };
  p.armNear = hand(p.armNear, 0); p.armFar = hand(p.armFar, 1);
  const gr = track2(K, "body", (k) => k.grow, 0, t), tw = track2(K, "body", (k) => k.toward, 0, t); if (gr > 0.01 || tw > 0.01) p.armNear = { ...p.armNear, grow: Math.max(0, gr), toward: Math.max(0, tw) };
  if (sh || sc) { const k = DEG * ((sh?.k ?? 0) + (sc ? 0.8 * (sc.k ?? 1) : 0)); p.head.tilt += k * Math.sin(57 * t); p.head.dy += 0.12 * k * Math.sin(63 * t); p.ox = (p0.ox ?? 0) + 0.05 * k * Math.sin(71 * t); }
  const q = t - HAIR_LAG, whip = lim((tiltAt(q) - tilt + 0.5 * p.facing * (yawAt(q) - yaw)) / DEG, 30) * DEG; p.follow.hair += whip; p.follow.tail += 1.2 * whip;
  return { ...s, pose: p };
}
