// Look v2 face: features on a flattened ellipsoid (they slide, narrow and disappear round the edge of the head), and the rules for changing one kind of eye or mouth into another.
import type { EyeMode, FaceGeo, FaceSpec, FaceState, MouthMode } from "../face2d";
import type { MouthP } from "../face3";
import { mixMouth, MOUTH_REST } from "../face3";
import { clamp01, lerp } from "../motion";

export const YAW2 = 0.95, PITCH2 = 0.16, EDGE_Z = 0.14, MIN_SX = 0.14; // rad at a full turn, rad at a full nod, features behind this depth are gone, narrowest feature
/** a point of the face (x, y in head half-widths / heights) after a turn (0..1, towards +x) and a nod (-1 up .. 1 down) */
export const onHead2 = (x: number, y: number, yaw: number, pitch = 0) => { const a = YAW2 * yaw, q = PITCH2 * pitch, z0 = Math.sqrt(Math.max(0, 1 - x * x - 0.3 * y * y)), X = x * Math.cos(a) + z0 * Math.sin(a), Z = z0 * Math.cos(a) - x * Math.sin(a);
  return { x: X, y: y * Math.cos(q) + Z * Math.sin(q), z: Z, sx: Math.max(MIN_SX, Math.min(1, z0 > 0 ? Z / z0 : 0)), vis: Z > EDGE_Z }; };
/** the same result type as faceGeo, so every eye, mouth and pair of glasses works on it */
export const faceGeo2 = (a: number, b: number, k: number, spec: FaceSpec, lw: number, pitch = 0): FaceGeo => { const P = (x: number, y: number) => onHead2(x, y, k, pitch), n = P(-spec.eyeSep, spec.eyeY), f = P(spec.eyeSep, spec.eyeY), m = P(0, spec.mouthY), r = spec.eyeR * a;
  return { a, b, k, lw, eyes: [{ x: n.x * a, y: n.y * b, sx: n.sx, r, side: -1, vis: true }, { x: f.x * a, y: f.y * b, sx: f.sx, r, side: 1, vis: f.vis && k < 0.9 }], mouth: { x: m.x * a, y: m.y * b, sx: m.sx } }; };

// ---------- morphs ----------
type EyeKind = "ball" | "arc" | "closed" | "pinch";
const KIND: Partial<Record<EyeMode, EyeKind>> = { happy_arc: "arc", closed_soft: "closed", closed_tight: "closed", squeeze: "pinch", x_out: "pinch", wink: "pinch" };
const kindOf = (m: EyeMode): EyeKind => KIND[m] ?? "ball";
export const isBall = (m: EyeMode) => kindOf(m) === "ball";
export const SQUEEZE = 0.12;
/** eyes of two different kinds swap in the middle, squeezed flat at that moment; equal kinds blend their numbers */
export const morphEyes = (A: FaceState, B: FaceState, k: number): Partial<FaceState> => { const u = clamp01(k), lid = lerp(A.lid, B.lid, k), same = A.eyes === B.eyes, base = { lidTilt: lerp(A.lidTilt ?? 0, B.lidTilt ?? 0, u), under: lerp(A.under ?? 0, B.under ?? 0, u), ...(A.pupil !== undefined || B.pupil !== undefined ? { pupil: lerp(A.pupil ?? 1, B.pupil ?? 1, u) } : {}) };
  if (same || (kindOf(A.eyes) === "ball" && kindOf(B.eyes) === "ball" && u >= 1)) return { eyes: B.eyes, lid, ...base };
  const E = u < 0.5 ? A : B; return { eyes: E.eyes, lid: E.lid, lidTilt: E.lidTilt, under: E.under, pupil: E.pupil, ...(u > 0 && u < 1 ? { eyeSq: kindOf(A.eyes) === kindOf(B.eyes) ? 1 - 0.35 * (1 - Math.abs(2 * u - 1)) : lerp(1, SQUEEZE, 1 - Math.abs(2 * u - 1)) } : {}) }; };

const Q = (p: Partial<MouthP>): MouthP => ({ ...MOUTH_REST, ...p });
/** kinds of mouth that can flow into each other. The others (wavy, zigzag teeth, tongue out ...) are pure ink and snap */
const FLOW: Partial<Record<MouthMode, (f: FaceState) => MouthP>> = { smile_closed: () => Q({ w: 0.3, lift: 0.1 }), smirk: () => Q({ w: 0.29, lift: 0.06, dx: 0.03 }), deadpan_dash: () => Q({ w: 0.2, lift: 0 }), frown: () => Q({ w: 0.25, lift: -0.07 }), talk_open_d: (f) => Q({ w: 0.28, h: 0.3 * f.open, lift: 0.03, tongue: 0.6 }), laugh_wide: (f) => Q({ w: 0.375, h: 0.34 * Math.max(0.5, f.open), lift: 0.06, tongue: 0.9 }), shock_o: () => Q({ w: 0.13, h: 0.22, round: 1 }),
  yell: (f) => Q({ w: 0.36, h: 0.36 + 0.16 * f.open, lift: -0.03, round: 0.35, teeth: 0.5, tongue: 1 }), sob: (f) => Q({ w: 0.3, h: 0.2 + 0.14 * f.open, lift: -0.1, round: 0.12, teeth: 0.15, tongue: 0.8 }), whistle: () => Q({ w: 0.075, h: 0.12, round: 1 }), para: (f) => f.mouthP ?? MOUTH_REST };
export const INK_OPENS = 0.12, OPEN_CLOSES = 0.88;
/** closed line to open mouth: the inside shows from 0.12 on; open to closed: the inside stays until 0.88; ink-only mouths change at 0.5 */
export const morphMouth = (A: FaceState, B: FaceState, k: number): Partial<FaceState> => { const u = clamp01(k), end = (f: FaceState): Partial<FaceState> => ({ mouth: f.mouth, open: f.open, mouthP: f.mouthP, smileDy: f.smileDy, smileDeep: f.smileDeep }); if (u <= 0) return end(A); if (u >= 1 && k <= 1.001) return end(B); const a = FLOW[A.mouth]?.(A), b = FLOW[B.mouth]?.(B); if (!a || !b) return end(u < 0.5 ? A : B);
  const m = mixMouth(a, b, k), ink = (q: MouthP) => q.h < 0.03; if (ink(a) && !ink(b)) m.h = u < INK_OPENS ? 0 : Math.max(0.03, m.h); else if (!ink(a) && ink(b)) m.h = u < OPEN_CLOSES ? Math.max(0.03, m.h) : 0; return { mouth: "para", mouthP: { ...m, h: Math.max(0, m.h) }, open: lerp(A.open, B.open, u) }; };

/** life of a sweat drop, u 0..1: it swells, slides down faster and faster, fades */
export const sweat2 = (u: number) => ({ size: clamp01(u / 0.28), fall: u < 0.3 ? 0 : Math.pow(clamp01((u - 0.3) / 0.7), 1.25), alpha: 1 - clamp01((u - 0.86) / 0.14) });
