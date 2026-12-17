// Hybrid25D v1 30-second showcase (900 frames @ 30 fps) as a JSON-friendly Beat[] manifest.
// Every number is plain data: a new video = a new manifest (script -> beats), no new engine code.
// Times inside a beat (keys, path, talk, vfx, captions) are SECONDS from the beat start.
import type { CamKey } from "./runtime";
import type { ActorTrack } from "./performance";

export type SetId = "court" | "balcony" | "garage" | "insert";
export type VfxSpec =
  | { kind: "ring"; t: number; at: [number, number, number]; size?: number }
  | { kind: "dust"; t: number; at: [number, number, number]; size?: number }
  | { kind: "speed"; t0: number; t1: number; dir: -1 | 1 }
  | { kind: "sparkle"; t0: number; t1: number; at: [number, number, number] };
export type BallFlight = { t: number; from: [number, number, number]; to: [number, number, number]; apex: number; dur: number; floor: [number, number, number] };
import type { CastDict } from "./roles";
export type Beat = {
  id: string; from: number; dur: number; set: SetId;
  cam?: { a: CamKey; b: CamKey }; cam9?: { a: CamKey; b: CamKey };   // 16:9 and 9:16 framings (eased over the beat)
  actors?: ActorTrack[]; ball?: BallFlight; vfx?: VfxSpec[];
  captions?: { t0: number; t1: number; text: string }[];
  badges?: { t: number; actor: string; name: string; role: string; color: string }[];
  insert?: { kind: "sneaker_macro" | "cross_section"; t0: number; t1: number }[];
  title?: { t: number; text: string; sub: string };
  cast?: CastDict; // optional per-beat cast: actor id -> preset name | { role, override } | { extra: true, seed } | CharacterSpec
};

const SON_C = "#2E9389", MOM_C = "#D4754B", DAD_C = "#6D4E3B";

export const SHOWCASE: Beat[] = [
  { // 0-5 s: court. Frame-0 hook: Son already sprinting with the ball; crouch, jump shot, landing squash, smirk to camera
    id: "court", from: 0, dur: 150, set: "court",
    cam: { a: { pos: [3.6, 1.2, 4.9], look: [0.9, 0.95, 0.1], fov: 38 }, b: { pos: [-1.6, 1.6, 5.6], look: [-4.3, 1.6, -0.5], fov: 44 } },
    cam9: { a: { pos: [2.9, 1.05, 3.6], look: [0.6, 0.95, 0.2], fov: 50 }, b: { pos: [-2.4, 1.6, 5.4], look: [-4.6, 1.95, -0.5], fov: 60 } },
    actors: [{ id: "son", mode: "run", prop: "basketball", ballRelease: 3.2,
      path: [{ t: 0, p: [3.2, 0, 0.3] }, { t: 2.45, p: [-3.4, 0, 0.3] }],
      jump: { t: 2.75, crouch: 0.2, air: 0.6, height: 0.55 },
      keys: [{ t: 0, view: "side_profile", facing: -1, expr: "smirk", arms: "relaxed" },
        { t: 2.45, view: "three_quarter", arms: "hold_ball", expr: "smirk", tr: 0.17 },
        { t: 2.78, arms: "shoot_ball", tr: 0.17 }, { t: 3.3, arms: "wave", tr: 0.2 },
        { t: 3.9, view: "three_quarter", facing: 1, arms: "relaxed", expr: "smirk", look: [-0.5, 0], tilt: -0.06, tr: 0.2 }, { t: 4.4, expr: "happy", tr: 0.15 }] }],
    ball: { t: 3.2, from: [-3.7, 2.0, 0.3], to: [-6.3, 3.2, -1.0], apex: 4.15, dur: 0.82, floor: [-5.85, 0.12, -0.55] },
    vfx: [{ kind: "speed", t0: 0, t1: 2.3, dir: -1 }, { kind: "dust", t: 2.47, at: [-3.4, 0, 0.3], size: 0.8 }, { kind: "ring", t: 3.55, at: [-3.4, 0, 0.3] }, { kind: "dust", t: 3.55, at: [-3.4, 0, 0.3] },
      { kind: "sparkle", t0: 4.05, t1: 4.6, at: [-6.3, 3.0, -1.0] }],
    captions: [{ t0: 0.2, t1: 2.4, text: "Saturday. The court is open." }, { t0: 3.7, t1: 4.95, text: "Nothing but net." }],
    badges: [{ t: 0.3, actor: "son", name: "SON", role: "the hooper", color: SON_C }],
  },
  { // 5-11 s: balcony. Mother waters the flower box behind the iron railing, turns to camera on an eye-dart, push to close-up
    id: "balcony", from: 150, dur: 180, set: "balcony",
    cam: { a: { pos: [2.6, 3.1, 9.6], look: [0.3, 4.4, 0.8], fov: 34 }, b: { pos: [1.15, 4.68, 4.5], look: [0.35, 4.58, 0.9], fov: 31 } }, // headroom: bun + ribbon never touch the top
    cam9: { a: { pos: [2.0, 3.2, 9.8], look: [0.35, 4.45, 0.8], fov: 38 }, b: { pos: [1.0, 4.55, 5.2], look: [0.35, 4.45, 0.9], fov: 46 } },
    actors: [{ id: "mother", mode: "stand", prop: "watering_can", gloves: true, path: [{ t: 0, p: [0.3, 3.45, 0.9] }],
      keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "content", arms: "relaxed" }, { t: 0.5, arms: "water", tr: 0.25 },
        { t: 2.6, arms: "relaxed", expr: "calm", tr: 0.22 }, { t: 3.25, view: "front", expr: "smirk", tr: 0.2 }, { t: 3.9, expr: "talk" },
        { t: 5.2, expr: "happy", tr: 0.15 }],
      talk: [[3.9, 5.1]] }],
    captions: [{ t0: 0.4, t1: 2.8, text: "Mum runs the balcony garden." }, { t0: 3.9, t1: 5.4, text: "\u201cThey grow if you talk to them.\u201d" }],
    badges: [{ t: 0.6, actor: "mother", name: "MOTHER", role: "the gardener", color: MOM_C }],
  },
  { // 11-17 s: garage. Father seated at the workbench with the wrench; deadpan to camera, then the skeptical skew
    id: "garage", from: 330, dur: 180, set: "garage",
    cam: { a: { pos: [0.6, 1.7, 5.4], look: [1.2, 1.1, -1.4], fov: 46 }, b: { pos: [0.35, 1.38, 2.35], look: [-0.5, 1.28, -1.2], fov: 33 } },
    cam9: { a: { pos: [-3.0, 1.7, 5.0], look: [0.7, 1.1, -1.6], fov: 60 }, b: { pos: [0.2, 1.4, 2.9], look: [-0.55, 1.2, -1.2], fov: 48 } }, // pickup sits behind Father in depth
    actors: [{ id: "father", mode: "seated", prop: "wrench", path: [{ t: 0, p: [-0.55, 0, -1.25] }],
      keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "deadpan", arms: "wrench", look: [0.6, -0.4] },
        { t: 0.45, arms: "wrench_up", tr: 0.14 }, { t: 0.9, arms: "wrench", tr: 0.14 }, { t: 1.35, arms: "wrench_up", tr: 0.14 }, { t: 1.8, arms: "wrench", tr: 0.14 },
        { t: 2.5, view: "front", expr: "deadpan", look: [0, 0], tr: 0.2 }, { t: 3.6, expr: "skeptical", tilt: 0.05, tr: 0.18 }, { t: 4.1, expr: "talk" },
        { t: 5.2, expr: "skeptical", tr: 0.13 }],
      talk: [[4.1, 5.1]] }],
    captions: [{ t0: 0.4, t1: 2.4, text: "Dad fixes everything." }, { t0: 4.0, t1: 5.6, text: "\u201cIt was never broken.\u201d" }],
    badges: [{ t: 0.6, actor: "father", name: "FATHER", role: "the fixer", color: DAD_C }],
  },
  { // 17-23 s: family walk across the square; Mother's praise lands, Son blushes 0 -> 1 with wide glossy eyes
    id: "walk", from: 510, dur: 180, set: "court",
    cam: { a: { pos: [-3.6, 1.45, 7.6], look: [-3.0, 1.0, 1.6], fov: 38 }, b: { pos: [2.2, 1.35, 6.4], look: [1.6, 1.15, 1.7], fov: 34 } },
    cam9: { a: { pos: [-2.6, 1.3, 6.6], look: [-3.6, 1.0, 1.6], fov: 50 }, b: { pos: [2.8, 1.3, 6.0], look: [1.2, 1.05, 1.7], fov: 56 } },
    actors: [
      { id: "father", mode: "walk", path: [{ t: 0, p: [-6.1, 0, 1.0] }, { t: 5.2, p: [0.1, 0, 1.0] }],
        keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "deadpan" }, { t: 3.6, expr: "smirk", look: [-0.7, 0], tr: 0.2 }] },
      { id: "mother", mode: "walk", prop: "basket", path: [{ t: 0, p: [-5.0, 0, 1.55] }, { t: 5.2, p: [1.2, 0, 1.55] }],
        keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "content", arms: "basket" }, { t: 1.2, expr: "talk", look: [0.8, -0.2] }, { t: 2.8, expr: "happy", tr: 0.15 }],
        talk: [[1.2, 2.7]] },
      { id: "son", mode: "walk", prop: "basketball", path: [{ t: 0, p: [-3.9, 0, 2.2] }, { t: 5.2, p: [2.3, 0, 2.2] }],
        keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "calm", arms: "hold_ball" },
          { t: 2.0, expr: "worried", look: [-0.8, 0.3], tr: 0.15 },
          { t: 2.5, expr: "flustered", blush: 0, glow: 0, tr: 0.15 }, { t: 2.65, blush: 1, glow: 1, tr: 2.0 }] },
    ],
    vfx: [{ kind: "sparkle", t0: 3.4, t1: 5.8, at: [1.3, 1.35, 2.2] }],
    captions: [{ t0: 1.2, t1: 2.9, text: "\u201cThat shot? Pure talent.\u201d" }, { t0: 3.4, t1: 5.6, text: "He will deny it. He is glowing." }],
  },
  { // 23-27 s: HTML/SVG inserts (no WebGL): sneaker side-dial macro, then the cutaway diagram
    id: "insert", from: 690, dur: 120, set: "insert",
    insert: [{ kind: "sneaker_macro", t0: 0, t1: 2.1 }, { kind: "cross_section", t0: 2.1, t1: 4.0 }],
    captions: [{ t0: 0.3, t1: 2.0, text: "The side dial lights up when he is proud." }, { t0: 2.3, t1: 3.9, text: "LED ring under the dial. Foam does the rest." }],
  },
  { // 27-30 s: wide shot, the whole family on the court + title badge
    id: "finale", from: 810, dur: 90, set: "court",
    cam: { a: { pos: [0.5, 1.6, 5.6], look: [0.1, 1.15, 0.4], fov: 40 }, b: { pos: [0.3, 1.95, 6.8], look: [0.1, 1.45, 0.3], fov: 42 } },
    cam9: { a: { pos: [0.5, 1.45, 5.6], look: [0.1, 1.45, 0.4], fov: 56 }, b: { pos: [0.3, 1.7, 6.6], look: [0.1, 1.7, 0.3], fov: 58 } },
    actors: [
      { id: "father", mode: "stand", path: [{ t: 0, p: [-1.15, 0, 0.1] }], keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "smirk", arms: "hips" }] },
      { id: "mother", mode: "stand", path: [{ t: 0, p: [0.1, 0, 0.45] }], keys: [{ t: 0, view: "front", expr: "happy", arms: "relaxed" }, { t: 0.4, arms: "wave", tr: 0.2 }] },
      { id: "son", mode: "stand", prop: "basketball", path: [{ t: 0, p: [1.2, 0, 0.8] }],
        keys: [{ t: 0, view: "three_quarter", facing: -1, expr: "smirk", arms: "hold_ball", blush: 0.35, glow: 1 }] },
    ],
    title: { t: 0.35, text: "FAMILY WEEKEND", sub: "Hybrid 2.5D \u00b7 v1" },
  },
];
export const SHOWCASE_FRAMES = 900;
