// Hybrid25D v1 30-second showcase (900 frames @ 30 fps) as a JSON-friendly Beat[] manifest.
// Every number is plain data: a new video = a new manifest (script -> beats), no new engine code.
// Times inside a beat (keys, path, talk, vfx, captions) are SECONDS from the beat start.
import type { CamTrack } from "./runtime";
import type { ActorTrack } from "./performance";

export type SetId = "court" | "balcony" | "garage" | "insert" | (string & {}); // any id added with registerSet (registry.ts)
export type VfxSpec =
  | { kind: "ring"; t: number; at: [number, number, number]; size?: number }
  | { kind: "dust"; t: number; at: [number, number, number]; size?: number; dir?: -1 | 1; power?: number } // dir: screen-x throw side (travel / kick direction)
  | { kind: "speed"; t0: number; t1: number; dir: -1 | 1 }
  | { kind: "sparkle"; t0: number; t1: number; at: [number, number, number] };
export type BallFlight = { t: number; from: [number, number, number]; to: [number, number, number]; apex: number; dur: number; floor: [number, number, number] };
import type { CastDict } from "./roles";
import type { BandId, LightBand } from "./lighting";
import type { AmbientSpec } from "./ambient";
import type { FrameSpec, TransitionKind } from "./frames";
import type { ItemSpec, HudSpec } from "./registry";
export type Beat = {
  id: string; from: number; dur: number; set: SetId;
  cam?: CamTrack; cam9?: CamTrack;   // 16:9 and 9:16 framings: a -> optional timed keys -> b (per-segment ease)
  actors?: ActorTrack[]; ball?: BallFlight; vfx?: VfxSpec[];
  captions?: { t0: number; t1: number; text: string }[];
  badges?: { t: number; actor: string; name: string; role: string; color: string }[];
  insert?: { kind: "sneaker_macro" | "cross_section"; t0: number; t1: number }[];
  title?: { t: number; text: string; sub: string };
  cast?: CastDict; // optional per-beat cast: actor id -> preset name | { role, override } | { extra: true, seed } | CharacterSpec
  // ---- v2 (all optional; a beat without them renders exactly like v1.5) ----
  shadowFit?: number; // close-ups (crisp shadows): half size in metres of the shadow map around the look point (default: smallest of 5, 7, 9, 11 that covers the shot)
  live?: number | false; // fluid videos: how much the held camera breathes (1 = normal, 0.5 for charts, false = locked)
  setOpts?: Record<string, unknown>; // options of a live set (taxi_cabin3: { speed, bump, brake })
  light?: BandId | LightBand;        // lighting band (lighting.ts)
  fx?: AmbientSpec[];                // ambient layers (ambient.tsx)
  frame?: FrameSpec[];               // frame-in-frame overlays (frames.tsx); a cctv / camcorder frame with fps steps the whole shot
  speech?: { t0: number; t1: number; actor: string; text: string; small?: string; label?: string; tagColor?: string }[];
  tail?: number; // frames this shot goes on after its cut, under the melt into the next one (set by flow3)
  transition?: { in?: TransitionKind; out?: TransitionKind; frames?: number; dir?: 1 | -1 }; // overlay half of a cut (camera half: camera.ts)
  step?: 1 | 2 | 3;                  // characters on ones / twos / threes; the camera stays on ones
  // ---- episode extensions (registry.ts; all optional) ----
  items?: ItemSpec[];                // 3D hero props / sprites / crowds by registered kind
  hud?: HudSpec[];                   // projected HTML/SVG overlays by registered kind (dial, cutaway card, rewind, ...)
  sfx?: { t: number; type: string; gain_db?: number; dur?: number }[]; // sound cues (beat seconds) -> cue JSON (scripts/ep1-export.mjs)
  play?: { t0: number; rate: number }; // footage time = t0 + rate * t (rate -3 = rewind at 3x); sfx stay in beat time
  look2?: import("./look2/presets2").Look2; // look v2 for this shot (mood, card options ...): read only when the video passes lookV2
  dof?: { amount?: number };         // focus haze: background recedes into the band fog past the subject (no blur pass)
};

const SON_C = "#2E9389", MOM_C = "#D4754B", DAD_C = "#6D4E3B";

export const SHOWCASE: Beat[] = [
  { // 0-5 s: court. Frame-0 hook: Son already sprinting + dribbling (3/4 run, 14 f/stride), gathers, 6 f crouch, jump shot,
    // eyes + chin track the ball up to the rim, swish (rim/net shake), proud smirk to camera, ball bounces with a squash
    id: "court", from: 0, dur: 150, set: "court",
    cam: { a: { pos: [5.6, 1.25, 5.2], look: [2.6, 1.0, 0.3], fov: 40 }, ease: "linear",
      keys: [{ t: 2.33, k: { pos: [-0.3, 1.25, 5.2], look: [-3.3, 1.0, 0.3], fov: 40 }, ease: "inout" },
             { t: 2.95, k: { pos: [-1.3, 0.62, 4.4], look: [-4.9, 1.8, -0.6], fov: 48 }, ease: "linear" }],
      b: { pos: [-1.45, 0.66, 4.7], look: [-4.95, 1.8, -0.6], fov: 48 } }, // low heroic angle on the jump
    cam9: { a: { pos: [5.3, 1.2, 5.0], look: [3.0, 1.0, 0.3], fov: 50 }, ease: "linear",
      keys: [{ t: 2.33, k: { pos: [-0.9, 1.2, 5.0], look: [-3.2, 1.0, 0.3], fov: 50 }, ease: "inout" },
             { t: 2.95, k: { pos: [-0.6, 0.62, 3.9], look: [-4.9, 2.05, -0.7], fov: 62 }, ease: "linear" }],
      b: { pos: [-0.75, 0.66, 4.15], look: [-4.95, 2.05, -0.7], fov: 62 } }, // low heroic diagonal: Son, rim and the whole arc in one portrait frame
    actors: [{ id: "son", mode: "run", prop: "basketball", ballRelease: 3.2, dribble: [0, 2.333], blinks: [2.45],
      // constant run speed (stride locked to travel, 14 f), then an eased stop that flows straight into the 0.26 s crouch
      path: [{ t: 0, p: [3.2, 0, 0.3] }, { t: 2.1, p: [-2.8, 0, 0.3], ease: "out" }, { t: 2.6, p: [-3.5, 0, 0.3] }],
      jump: { t: 2.62, crouch: 0.26, air: 0.62, height: 0.55 },
      keys: [{ t: 0, view: "three_quarter", facing: -1, expr: "smirk", arms: "relaxed" },
        { t: 2.333, arms: "gather", tr: 0.2 },                                   // ball back in both hands, load into the crouch
        { t: 2.88, arms: "shoot_ball", expr: "look_up", tilt: -0.08, tr: 0.15 }, // takeoff: arms rise, eyes already on the rim
        { t: 3.4, look: [0.55, -1.0], tilt: -0.16, tr: 0.2 },                     // eyes + chin follow the ball up the arc
        { t: 3.55, arms: "relaxed", tr: 0.25 },                                  // landing: follow-through drops
        { t: 3.72, look: [0.72, -1.0], tilt: -0.2, tr: 0.2 },                     // apex
        { t: 3.94, look: [0.82, -0.55], tilt: -0.12, tr: 0.12 },                  // drops into the rim
        { t: 4.1, facing: 1, expr: "proud", look: [0, 0], tilt: -0.04, tr: 0.12 }, // swish -> snap round to camera, proud smirk
        { t: 4.55, expr: "happy", tr: 0.15 }] }],
    ball: { t: 3.2, from: [-3.78, 1.99, 0.45], to: [-6.3, 3.2, -1.0], apex: 3.85, dur: 0.82, floor: [-5.5, 0.172, -0.35] },
    vfx: [{ kind: "speed", t0: 1.5, t1: 2.2, dir: -1 }, { kind: "dust", t: 2.88, at: [-3.5, 0, 0.3], size: 0.55, dir: 1, power: 0.7 }, { kind: "ring", t: 3.5, at: [-3.5, 0, 0.3] }, { kind: "dust", t: 3.5, at: [-3.5, 0, 0.3], size: 0.8, dir: -1 },
      { kind: "sparkle", t0: 4.05, t1: 4.7, at: [-6.3, 3.0, -1.0] }],
    captions: [{ t0: 0.2, t1: 2.3, text: "Saturday. The court is open." }, { t0: 3.7, t1: 4.95, text: "Nothing but net." }],
    badges: [{ t: 0.3, actor: "son", name: "SON", role: "the hooper", color: SON_C }],
  },
  { // 5-11 s: balcony. Mother (eyes open, natural blinks) lifts the can over the flower box and waters; a blink on the head
    // turn, then she talks to camera (varied mouth shapes). High wide street angle -> push to a close-up with headroom
    id: "balcony", from: 150, dur: 180, set: "balcony",
    cam: { a: { pos: [3.0, 4.6, 9.6], look: [0.7, 4.3, 0.8], fov: 34 }, b: { pos: [1.4, 4.7, 4.5], look: [0.6, 4.58, 0.9], fov: 31 } },
    cam9: { a: { pos: [2.3, 4.5, 9.8], look: [0.75, 4.35, 0.8], fov: 40 }, b: { pos: [1.25, 4.55, 5.2], look: [0.6, 4.45, 0.9], fov: 46 } },
    actors: [{ id: "mother", mode: "stand", prop: "watering_can", gloves: true, path: [{ t: 0, p: [0.42, 3.45, 0.9] }], blinks: [1.6, 2.95],
      pour: [0.55, 2.3],
      keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "calm", arms: "relaxed", look: [0.4, 0.3] },
        { t: 0.35, arms: "water", look: [0.6, 0.6], tilt: 0.1, tr: 0.3, ease: "out" },   // can rises (ease-out), head + eyes dip to the flowers
        { t: 2.6, arms: "relaxed", look: [0.3, 0.2], tilt: 0, tr: 0.3, ease: "in" },     // lowers (ease-in)
        { t: 3.05, view: "front", expr: "smirk", look: [0, 0], tr: 0.2 }, { t: 3.9, expr: "talk" }, // v2: these two keys were swallowed by the comment above in v1.5
        { t: 5.2, expr: "happy", tr: 0.15 }],
      talk: [[3.9, 5.1]] }],
    captions: [{ t0: 0.4, t1: 2.8, text: "Mum runs the balcony garden." }, { t0: 3.9, t1: 5.4, text: "\u201cThey grow if you talk to them.\u201d" }],
    badges: [{ t: 0.6, actor: "mother", name: "MOTHER", role: "the gardener", color: MOM_C }],
  },
  { // 11-17 s: garage. Father seated at the workbench, both hands up on the bench, wrist-turning the wrench on the hub;
    // glances prop -> camera -> prop, then turns to camera: deadpan, the skeptical skew, "It was never broken."
    id: "garage", from: 330, dur: 180, set: "garage",
    cam: { a: { pos: [0.6, 1.7, 5.4], look: [1.2, 1.1, -1.4], fov: 46 }, b: { pos: [0.35, 1.38, 2.35], look: [-0.5, 1.28, -1.2], fov: 33 } },
    cam9: { a: { pos: [-3.0, 1.7, 5.0], look: [0.7, 1.1, -1.6], fov: 60 }, b: { pos: [0.2, 1.4, 2.9], look: [-0.55, 1.2, -1.2], fov: 48 } }, // pickup sits behind Father in depth
    actors: [{ id: "father", mode: "seated", prop: "wrench", path: [{ t: 0, p: [-0.48, 0, -1.25] }], wrist: [0.2, 5.7], blinks: [1.05, 2.45],
      keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "deadpan", arms: "wrench", look: [0.6, 0.6] },
        { t: 1.1, look: [-0.2, 0], tr: 0.12 }, { t: 1.55, look: [0.6, 0.6], tr: 0.12 },   // quick glance to camera and back to the hub
        { t: 2.5, view: "front", expr: "deadpan", look: [0, 0], tr: 0.2 }, { t: 3.6, expr: "skeptical", tilt: 0.05, tr: 0.18 }, { t: 4.1, expr: "talk" },
        { t: 5.2, expr: "skeptical", tr: 0.13 }],
      talk: [[4.1, 5.1]] }],
    captions: [{ t0: 0.4, t1: 2.4, text: "Dad fixes everything." }, { t0: 4.0, t1: 5.6, text: "\u201cIt was never broken.\u201d" }],
    badges: [{ t: 0.6, actor: "father", name: "FATHER", role: "the fixer", color: DAD_C }],
  },
  { // 17-23 s: family stroll (planted feet, hip bob, counter-swing). Mother's praise lands; Son: surprised/shy beat ->
    // smirk, blush in 3 readable stages (ticks 0.25 -> peach 0.55 -> coral-rose 1.0 warming the ears first)
    id: "walk", from: 510, dur: 180, set: "court",
    // cameras truck WITH the family at their walking speed (linear, same 5.2 s), then hold: nobody drifts out of frame
    cam: { a: { pos: [-1.9, 1.45, 7.2], look: [-1.85, 1.0, 1.4], fov: 33 }, ease: "linear", keys: [{ t: 5.2, k: { pos: [1.7, 1.42, 6.9], look: [1.75, 1.05, 1.4], fov: 32 } }], b: { pos: [1.7, 1.42, 6.9], look: [1.75, 1.05, 1.4], fov: 32 } },
    cam9: { a: { pos: [-2.0, 1.35, 8.3], look: [-2.0, 1.0, 1.4], fov: 54 }, ease: "linear", keys: [{ t: 5.2, k: { pos: [1.6, 1.35, 8.3], look: [1.6, 1.0, 1.4], fov: 54 } }], b: { pos: [1.6, 1.35, 8.3], look: [1.6, 1.0, 1.4], fov: 54 } },
    actors: [
      { id: "father", mode: "walk", path: [{ t: 0, p: [-3.1, 0, 0.85] }, { t: 5.2, p: [0.5, 0, 0.85] }], blinks: [3.55],
        keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "warm_stache", arms: "hip_rest" }, { t: 3.6, look: [0.5, 0.1], tr: 0.2 }] },
      { id: "mother", mode: "walk", prop: "basket", path: [{ t: 0, p: [-2.05, 0, 1.45] }, { t: 5.2, p: [1.55, 0, 1.45] }],
        keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "calm", arms: "basket" }, { t: 1.2, expr: "talk", look: [0.8, -0.1] }, { t: 2.8, expr: "beam", tr: 0.15 }],
        talk: [[1.2, 2.7]] },
      { id: "son", mode: "walk", prop: "basketball", path: [{ t: 0, p: [-1.0, 0, 2.05] }, { t: 5.2, p: [2.6, 0, 2.05] }],
        keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "calm", arms: "hold_ball" },
          { t: 2.0, expr: "surprised_shy", look: [-0.6, 0.1], tr: 0.12 },
          { t: 2.4, expr: "smirk", look: [0.3, 0.2], blush: 0.25, tr: 0.2 },
          { t: 2.75, blush: 0.55, tr: 0.25 },
          { t: 3.1, blush: 1, glow: 1, tr: 0.35 }] },
    ],
    vfx: [{ kind: "sparkle", t0: 3.4, t1: 5.8, at: [2.0, 1.35, 2.05] }],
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
    cam9: { a: { pos: [0.3, 1.4, 7.1], look: [0.05, 1.3, 0.4], fov: 54 }, b: { pos: [0.2, 1.65, 7.9], look: [0.05, 1.55, 0.3], fov: 55 } },
    actors: [
      { id: "father", mode: "stand", path: [{ t: 0, p: [-1.15, 0, 0.1] }], blinks: [1.3], keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "warm_stache", arms: "hip_rest" }] },
      { id: "mother", mode: "stand", path: [{ t: 0, p: [0.1, 0, 0.45] }], blinks: [0.95, 2.4], keys: [{ t: 0, view: "front", expr: "beam", arms: "relaxed" }, { t: 0.4, arms: "wave", tr: 0.2 }] },
      { id: "son", mode: "stand", prop: "basketball", path: [{ t: 0, p: [1.2, 0, 0.8] }],
        keys: [{ t: 0, view: "three_quarter", facing: -1, expr: "smirk", arms: "hold_ball", blush: 0.35, glow: 1 }] },
    ],
    title: { t: 0.35, text: "FAMILY WEEKEND", sub: "Hybrid 2.5D \u00b7 v1" },
  },
];
export const SHOWCASE_FRAMES = 900;
