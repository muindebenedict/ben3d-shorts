// Manifest actor track -> Pose2D + world position for time t (seconds since the shot start). Pure + deterministic.
// Pose-to-pose: every key HOLDS (flat tangents) and switches with a snappy 4-8 frame eased transition; arm changes travel
// on curved bezier arcs; blinks, eye-darts before turns, talk syllables, gait and jumps are generated here.
import { Pose2D, POSE_DEFAULT, ArmPose, LegPose, PropState, P2 } from "./rig2d";
import { EXPR, face, FaceState } from "./face2d";
import { View, viewK } from "./metrics";
import { F, arc2, blinkAt, clamp01, easeInOutCubic, follow, hash, jumpState, lerp, JumpSpec, STRIDE_F, frac, cyc, BOB, settle, easeBy, EaseName, smooth } from "./motion";
import { WORLD_FIG_H } from "./metrics";
import { breathe } from "./motion";
import { STYLE } from "./style";
import { GROUNDS } from "./registry";
import { ARMS3, ARMS_FRONT3, NATURAL_FRONT, NATURAL_SIDE, FAR_ARM3, LAP3, STANCES3, ArmPreset3, Stance3 } from "./poses3";
import { gripOf, SEAT3, seatLegs } from "./seat3";
import { applyActs, applyGait3, Act, Gait3 } from "./moves3";
import { applySpeech, Speech3 } from "./speech3";
import { FREE_ARMS, stepVary, twoHands } from "./acting3";
import { HOLD3, isProp3 } from "./parts/props3";
import type { OnHead3 } from "./parts/onhead3";

export type Stance = "stand" | "skate" | "surf" | "topple" | "wedge" | "wedge2" | "brace" | "sit_edge" | "sit_floor" | "step" | "plank" | "tug" | "lean_in" | "lock" | "strain" | "faceplant" | "heave" | "kick" | "bow" | "crouch" | "heels_out"
  | "sit_chamber" | "sit_kick" | "back_off" | "leap" | "lunge" | "kneel" | "dig" | "towed" | "stoop" | Stance3; // slope work and knocks (Act 3 patch)
export type ArmPreset = "relaxed" | "talk_open" | "talk_both" | "point" | "wave" | "hold_ball" | "shoot_ball" | "water" | "wrench" | "wrench_up" | "basket" | "hips"
  | "hold_front" | "tray" | "clipboard" | "pointer" | "cook" | "pocket" | "pockets" | "gather" | "hip_rest"
  | "link" | "flail" | "balance" | "reach_table" | "brace_walls" | "offer" | "dangle" | "halt" | "head_grab" | "shield" | "belly" | "shout" | "sip" | "tow" | "hug_bag" | "splat" | "cheer" | "cheer_one" | "arms_crossed" | "cover_mouth" | "phone" | "phone_up" | "rub_eyes" | "shove" | "write" | "tap" | "wave_out" | "grip_pull" | "grip_heave" | "grip_bar" | "adjust_glasses" | "clap" | "elbow_back" | "elbow_jab" | "slap_down" | "loop_pull" | "duck_cover" | "brace_back" | "tuck" | "hook" | "haul_side" | "strap_out" | "fling" | "jam" | "catch_low" | "hug_front" | "palms_down" | "wrists_up" | "wrists_pull" | ArmPreset3;
export type ActorKey = { t: number; expr?: string; arms?: ArmPreset; view?: View; facing?: 1 | -1; look?: P2; blush?: number; lid?: number; tilt?: number; tr?: number; glow?: number;
  stance?: Stance; // body stance while not walking (sticky): skating, bracing, wedged, toppling, ...
  ease?: EaseName }; // ease of this key's transition (arms, tilt, look): "out" = fast start, soft landing (raise); "in" = soft start (lower)
export type PathKey = { t: number; p: [number, number, number]; ease?: "out" | "in" | "inout" }; // ease of the segment that STARTS here (default linear)
export type ActorTrack = {
  id: string; mode?: "stand" | "walk" | "run" | "seated"; path: PathKey[]; keys: ActorKey[]; talk?: [number, number][];
  jump?: { t: number; crouch: number; air: number; height: number }; prop?: PropState["kind"] | "none"; ballRelease?: number; seed?: number; gloves?: boolean;
  propOff?: number; // the held prop is gone from this time (knocked away, handed over)
  calm?: boolean; // background extra: slow sparse blinks, no eye-darts (fewer canvas redraws)
  dribble?: [number, number]; // run/walk with a basketball: bounce it once per stride between t0 and t1 (ball back in hand at t1)
  bump?: number[];            // in a car seat: the road bumps at these times (same list as the set's setOpts.bump): the body hops off the cushion, the hands stay on the wheel
  blinks?: number[];          // extra crisp 4-5 frame blinks (e.g. on a head turn), on top of the automatic ones
  wrist?: [number, number];   // wrench / tool: wrist-turning ratchet motion between t0 and t1
  pour?: [number, number];    // watering can: gentle pouring wrist bob between t0 and t1
  ground?: string; // named surface (registry.ts GROUNDS): path y is then the height ABOVE that surface; feet follow the slope, a seated body tilts with it
  armsRun?: boolean; // run mode: the keyed arms win over the running fists (carrying or slapping something on the run)
  backstep?: boolean; // walk mode, moving against `facing`: the soles step backward (edging away from something in front)
  hop?: { t0: number; t1: number; h: number }; // ballistic hop between two spots of a `ground` surface (off the side of a ramp): h = apex above the higher end
  floorY?: number; // contact-shadow height when the path itself lifts the body (e.g. lying on its side)
  roll?: { t: number; v: number }[]; // whole-body roll about the feet (rad, + = counter-clockwise on screen), eased between keys
  pack?: { off?: number; slip?: number; on?: number }; // worn brick backpack: strap bounce always on, strap slips down at `slip`, detached from time `off`
  hide?: [number, number];    // hidden between these times
  back?: boolean;             // seen from behind for the whole track (no face; hair, hood and backpack on the camera side)
  mark?: { kind: "scuff" | "swell" | "bandage" | "tired"; keys: { t: number; v: number }[] }; // gag mark that stays and fades: carry the end value into the next beat
  coat?: { t: number; v: number }[]; drip?: { t: number; v: number }[]; // red volcano foam on head and shoulders (0..1), and how far it has run
  loopAt?: number; socksAt?: number; // Sam's tape loop hangs on the near elbow / the shoes are gone, from this time (0 = the whole beat)
  headTint?: { col: string; keys: { t: number; v: number }[] };                    // whole-head emotion wash (EMO in characters.ts)
  gait?: Gait3;               // kit 3: a named walk / run (moves3.ts GAITS3) replaces the two standard ones while the path moves
  acts?: Act[];               // kit 3: timed body acts layered on the keys (moves3.ts ACTS3): take, dodge, slip, push, laugh, ...
  speech?: Speech3;           // kit 3: word times drive mouth, brows, blinks, nods and gestures (speech3.ts); replaces `talk`
  carYaw?: number;            // stance "drive": the way the car points (rad, as the item's yaw); default along +x, or -x with facing -1
  plane?: number;             // the picture plane of this figure keeps this angle (0 = square to +z) instead of turning to the camera: a long lying body turns about its feet, so close cameras would swing its head away
  pull?: number;              // depth-tested as if this much closer to the camera (m): seated in a car or at a table, the body lies over the seat and the wheel
  pin?: import("./hold3").Pin3; // kit 3: palms that stay on a point of the 3D world (hold3.ts): a bed post, a rail, the edge of a blanket
  pageTurns?: number[];       // kit 3 book: a page goes over at these times
  onHead?: { kind: OnHead3; t0?: number; t1?: number }[]; // kit 3: things that ride on the head
  propRot?: number; propHand?: "near" | "far"; // kit 3 props (parts/props3.ts): extra turn (rad) and which hand
  wavePh?: number;            // background people (items.tsx): the wave stands at this phase (0..1), every phase is drawn once
  act2?: import("./look2/acting2").Act2; // look v2: staggered pose-key timeline, runs only with lookV2.acting
  breathe?: boolean;          // v2: idle chest breathing (quantized, ~3 redraws/s). Default: on for stand/seated in style v2
};
export type ResolveOpts = { scale?: number; hipY?: number; leg?: number; ank?: number; cam?: [number, number]; acting?: boolean /* set by fluid3.ts: eyes jump instead of glide, hands take turns, steps differ (acting3.ts) */ }; // cast build (ank = ankle height above the sole, shoeH * 0.62 in the rig) + camera (x, z) for planted feet

const ARMS: Record<ArmPreset, [ArmPose, ArmPose]> = { ...ARMS3,
  relaxed: [{ hand: [0.05, -0.235], shape: "relaxed" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  talk_open: [{ hand: [0.16, -0.09], shape: "open_talk", rot: -0.5 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  talk_both: [{ hand: [0.17, -0.08], shape: "open_talk", rot: -0.6 }, { hand: [0.15, -0.09], shape: "open_talk", rot: -0.6 }],
  point: [{ hand: [0.26, 0.03], shape: "point" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  wave: [{ hand: [0.09, 0.19], shape: "wave", rot: -0.3 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  hold_ball: [{ hand: [0.15, -0.185], shape: "open_talk", rot: -1.2, cradle: 1 }, { hand: [0.02, -0.18], shape: "relaxed", rot: -0.35 }], // ball hugged at the chest in the bent near arm (forearm across its lower half), free arm hangs and swings: never a rigid arm jutting forward
  shoot_ball: [{ hand: [0.2, 0.24], shape: "open_talk", rot: -1.5 }, { hand: [0.17, 0.26], shape: "open_talk", rot: -1.3 }], // ball rides the forward (far) hand: released just above / outside the face, never over an eye // release in front of the face, never behind the head
  water: [{ hand: [0.24, 0.08], shape: "grip_prop", rot: 0.15 }, { hand: [0.12, -0.12], shape: "relaxed" }], // can lifted to chest height over the flower box (never up at the face)
  wrench: [{ hand: [0.21, -0.065], shape: "grip_prop" }, { hand: [0.15, -0.075], shape: "relaxed", rot: 0.9 }], // both hands down on the bench top, wrench angled forward at the part
  wrench_up: [{ hand: [0.18, 0.04], shape: "grip_prop" }, { hand: [0.15, -0.055], shape: "relaxed", rot: 0.9 }],
  basket: [{ hand: [0.03, -0.2], shape: "grip_prop" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  hips: [{ hand: [0.05, -0.14], shape: "fist" }, { hand: [0.05, -0.14], shape: "fist" }],
  pocket: [{ hand: [-0.015, -0.205], shape: "pocket" }, { hand: [0.05, -0.235], shape: "relaxed" }],   // near hand tucked in the jacket pocket
  pockets: [{ hand: [-0.015, -0.205], shape: "pocket" }, { hand: [0.0, -0.205], shape: "pocket" }],
  hip_rest: [{ hand: [-0.06, -0.212], shape: "relaxed", soft: 0.4 }, { hand: [0.03, -0.23], shape: "relaxed" }], // near hand relaxed at the hip side, clear of the belt + tool pouch
  gather: [{ hand: [0.18, -0.095], shape: "open_talk", rot: -1.3 }, { hand: [0.075, -0.09], shape: "open_talk", rot: -1.0 }], // both hands on the ball, crouch load
  hold_front: [{ hand: [0.13, -0.1], shape: "grip_prop", rot: -0.4 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  tray: [{ hand: [0.15, 0.0], shape: "open_talk", rot: -1.5 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  clipboard: [{ hand: [0.1, -0.1], shape: "grip_prop", rot: -0.6 }, { hand: [0.12, -0.08], shape: "point", rot: -0.3 }],
  pointer: [{ hand: [0.2, -0.02], shape: "grip_prop" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  cook: [{ hand: [0.17, -0.07], shape: "grip_prop" }, { hand: [0.12, -0.12], shape: "relaxed", rot: 0.3 }],
  flail: [{ hand: [-0.2, 0.09], shape: "wave", rot: 0 }, { hand: [0.21, 0.12], shape: "wave", rot: 0 }],             // windmilling for balance (animated below)
  balance: [{ hand: [-0.23, -0.03], shape: "open_talk" }, { hand: [0.23, 0.0], shape: "open_talk" }],                  // calm surfer arms
  reach_table: [{ hand: [0.24, -0.1], shape: "open_talk" }, { hand: [0.255, -0.075], shape: "open_talk" }],
  brace_walls: [{ hand: [-0.21, 0.06], shape: "open_talk" }, { hand: [0.21, 0.06], shape: "open_talk" }],              // palms flat on two walls
  offer: [{ hand: [0.2, -0.045], shape: "grip_prop" }, { hand: [0.05, -0.235], shape: "relaxed" }],
  dangle: [{ hand: [0.25, 0.035], shape: "grip_prop" }, { hand: [0.05, -0.14], shape: "fist" }],
  halt: [{ hand: [0.05, -0.14], shape: "fist" }, { hand: [0.22, 0.07], shape: "open_talk", rot: -1.0 }],               // flat palm: stop
  head_grab: [{ hand: [-0.04, 0.17], shape: "open_talk", rot: 0.6 }, { hand: [0.13, 0.17], shape: "open_talk", rot: -0.6 }],
  shield: [{ hand: [0.15, 0.1], shape: "grip_prop" }, { hand: [0.17, 0.06], shape: "grip_prop" }],                     // clipboard up in front of the face
  belly: [{ hand: [0.08, -0.17], shape: "relaxed", rot: 0.9 }, { hand: [0.1, -0.15], shape: "relaxed", rot: 1.0 }],
  sip: [{ hand: [0.25, 0.02], shape: "grip_prop", rot: -0.3 }, { hand: [0.2, -0.11], shape: "fist" }],
  tow: [{ hand: [-0.235, -0.03], shape: "fist", rot: 0.2 }, { hand: [0.2, 0.06], shape: "open_talk" }],                 // near arm dragged straight back by a strap
  cheer: [{ hand: [-0.17, 0.2], shape: "wave", rot: -0.1 }, { hand: [0.2, 0.2], shape: "wave", rot: 0.1 }],                       // both hands up
  cheer_one: [{ hand: [0.21, 0.19], shape: "fist" }, { hand: [0.07, -0.21], shape: "fist" }],
  arms_crossed: [{ hand: [0.115, -0.115], shape: "relaxed", rot: 0.5 }, { hand: [0.03, -0.12], shape: "relaxed", rot: 0.5 }],
  cover_mouth: [{ hand: [0.13, 0.06], shape: "relaxed", rot: -0.5 }, { hand: [0.07, -0.13], shape: "relaxed" }],
  phone: [{ hand: [0.15, -0.055], shape: "grip_prop", rot: -0.7 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  phone_up: [{ hand: [0.25, 0.045], shape: "grip_prop", rot: -0.35 }, { hand: [0.05, -0.235], shape: "relaxed" }],       // filming: phone held up at eye height
  rub_eyes: [{ hand: [0.045, 0.125], shape: "fist", rot: -0.4 }, { hand: [0.15, 0.13], shape: "fist", rot: 0.4 }],
  shove: [{ hand: [0.265, -0.01], shape: "open_talk", rot: -0.9 }, { hand: [0.25, 0.03], shape: "open_talk", rot: -0.9 }],  // both palms flat on somebody's shoulder
  write: [{ hand: [0.215, -0.13], shape: "grip_prop", rot: 0.3 }, { hand: [0.14, -0.155], shape: "relaxed", rot: 0.7 }],
  wave_out: [{ hand: [0.25, 0.09], shape: "wave", rot: 0.15 }, { hand: [0.05, -0.235], shape: "relaxed" }],           // clear of the head in three-quarter views
  tap: [{ hand: [0.245, -0.12], shape: "point", rot: 0.35 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  hug_bag: [{ hand: [0.17, -0.13], shape: "open_talk", rot: -0.35 }, { hand: [0.1, -0.175], shape: "open_talk" }],               // both arms wrapped around a paper bag
  splat: [{ hand: [0.235, -0.085], shape: "open_talk" }, { hand: [0.1, 0.1], shape: "open_talk" }],                      // face down: palms slapped on the floor
  shout: [{ hand: [0.1, 0.1], shape: "open_talk", rot: 0.5 }, { hand: [0.25, 0.06], shape: "point" }],
  grip_pull: [{ hand: [0.24, 0.07], shape: "fist" }, { hand: [0.2, 0.09], shape: "fist" }],                           // both fists up on a handle at chin height (short teen at a locker)
  adjust_glasses: [{ hand: [0.115, 0.15], shape: "point", rot: -1.1 }, { hand: [0.06, -0.2], shape: "relaxed" }],          // fingertip on the bridge of the glasses
  clap: [{ hand: [0.16, -0.01], shape: "open_talk", rot: -1.3 }, { hand: [0.15, 0.0], shape: "open_talk", rot: -1.2 }],      // palms together in front of the chest (key it against talk_both for the beat)
  // an elbow knock: wound up behind the ribs, then the point of the elbow drives forward at chest height (forearm folded back)
  // Act 4: the elbow through the loop (it leads, the free arm trails), both hands hauling a frame sideways, wrenching out of two straps, the throw, jamming wedges at floor level, scooping something off the floor, a bag caught against the chest
  hook: [{ hand: [-0.2, 0.05], shape: "wave", rot: 0 }, { hand: [0.02, 0.06], shape: "fist", elbowFwd: true }],
  haul_side: [{ hand: [0.21, 0.03], shape: "fist" }, { hand: [0.15, 0.03], shape: "fist" }],
  strap_out: [{ hand: [-0.15, 0.02], shape: "fist" }, { hand: [-0.07, 0.07], shape: "fist" }],
  fling: [{ hand: [0.26, 0.05], shape: "open_talk", rot: -0.3 }, { hand: [0.24, 0.1], shape: "open_talk", rot: -0.3 }],
  jam: [{ hand: [0.21, -0.17], shape: "fist" }, { hand: [0.17, -0.2], shape: "fist" }],
  catch_low: [{ hand: [0.22, -0.2], shape: "open_talk", rot: -0.6 }, { hand: [0.18, -0.22], shape: "open_talk", rot: -0.6 }],
  hug_front: [{ hand: [0.14, -0.07], shape: "open_talk", rot: -1.0 }, { hand: [0.12, 0.0], shape: "open_talk", rot: -0.9 }],
  // Act 6, body lying flat (stance "plank" rolled 1.36): palms pressed on the floor beside the chest; both arms hauled up past the head; and whoever holds those wrists
  palms_down: [{ hand: [0.2, -0.1], shape: "open_talk", rot: 0.2 }, { hand: [0.06, 0.02], shape: "open_talk", rot: 0.2 }],
  wrists_up: [{ hand: [-0.13, 0.17], shape: "relaxed" }, { hand: [-0.2, 0.1], shape: "relaxed" }],
  link: [{ hand: [0.33, -0.08], shape: "fist" }, { hand: [0.2, -0.1], shape: "relaxed" }],
  wrists_pull: [{ hand: [0.31, -0.12], shape: "fist" }, { hand: [0.19, -0.26], shape: "fist" }],
  slap_down: [{ hand: [0.21, 0.16], shape: "open_talk", rot: 0.5 }, { hand: [0.17, 0.14], shape: "open_talk", rot: 0.5 }],
  loop_pull: [{ hand: [0.235, 0.085], shape: "fist" }, { hand: [0.12, -0.02], shape: "fist" }],          // Act 4: both palms slapping tape down onto a waist-high rail
  elbow_back: [{ hand: [0.09, -0.05], shape: "fist" }, { hand: [0.12, 0.05], shape: "relaxed", rot: -0.5 }],
  elbow_jab: [{ hand: [0.13, 0.05], shape: "relaxed", rot: -0.5 }, { hand: [0.0, 0.05], shape: "fist", elbowFwd: true }],
  tuck: [{ hand: [0.235, -0.055], shape: "fist" }, { hand: [0.03, -0.225], shape: "relaxed" }],                                    // reaching low and forward to slip something behind a thing on a table
  brace_back: [{ hand: [-0.15, -0.195], shape: "relaxed", rot: -1.2 }, { hand: [-0.09, -0.225], shape: "relaxed", rot: -1.2 }],            // seated, leaning back on both hands
  duck_cover: [{ hand: [0.1, 0.21], shape: "open_talk", rot: 0.9 }, { hand: [0.15, 0.19], shape: "open_talk", rot: 0.5 }],     // both forearms thrown up over the head
  // a school locker has a short pull bar: one fist on it, the other arm at rest
  grip_bar: [{ hand: [0.05, -0.235], shape: "relaxed" }, { hand: [0.172, 0.118], shape: "fist" }],
  grip_heave: [{ hand: [0.28, 0.07], shape: "fist" }, { hand: [0.12, 0.07], shape: "fist" }],                            // same grip with the body hung back in "heave": reach pushed forward and down so the fists stay on the handle
};
// stances: planted feet + hip drop + lean for a body that is NOT walking (skating at 10 %, bracing, toppling). Feet stay on the
// ground line (y 0) unless the pose is a brace / wedge against a vertical surface.
const STANCES: Record<Stance, { near: LegPose; far: LegPose; drop: number; lean: number; seatY?: number; wob?: number; ox?: number }> = { ...STANCES3,
  stand: { near: { foot: [-0.012, 0] }, far: { foot: [0.025, 0] }, drop: 0, lean: 0 },
  skate: { near: { foot: [-0.12, 0] }, far: { foot: [0.17, 0], pitch: 0 }, drop: 0.055, lean: -0.17, wob: 1 },           // leaning back, feet leading
  surf: { near: { foot: [-0.15, 0] }, far: { foot: [0.17, 0] }, drop: 0.085, lean: 0.12, wob: 0.35 },
  topple: { near: { foot: [-0.03, 0] }, far: { foot: [0.04, 0] }, drop: 0.012, lean: 1.12 },                             // soles locked, body keeps going
  // chimney wedge (front view): both soles flat on walls 0.86 m apart (0.291 H for the teen), knees out
  wedge: { near: { foot: [0.291, 0.15], wall: 1 }, far: { foot: [0.291, 0.21], wall: 1 }, drop: 0, lean: 0 },
  wedge2: { near: { foot: [0.291, 0.22], wall: 1 }, far: { foot: [0.291, 0.14], wall: 1 }, drop: 0.012, lean: 0 },
  // soles glued to the floor: lock -> strain -> the whole body hinges over them onto its face
  lock: { near: { foot: [-0.09, 0] }, far: { foot: [0.12, 0] }, drop: 0.012, lean: 0.06 },
  strain: { near: { foot: [-0.09, 0] }, far: { foot: [0.12, 0] }, drop: 0.014, lean: 0.3 },
  faceplant: { near: { foot: [-0.09, 0] }, far: { foot: [0.12, 0] }, drop: 0.045, lean: 1.95, ox: -0.2 },
  brace: { near: { foot: [-0.21, 0.13], pitch: -0.7 }, far: { foot: [0.05, 0] }, drop: 0.045, lean: 0.24 },              // one heel back on the bedpost
  sit_edge: { near: { foot: [0.15, 0] }, far: { foot: [0.19, 0] }, drop: 0, lean: 0.03, seatY: 0.3 },
  sit_floor: { near: { foot: [0.24, 0], pitch: 0.7 }, far: { foot: [0.28, 0], pitch: 0.7 }, drop: 0, lean: -0.12, seatY: 0.075 },
  plank: { near: { foot: [-0.03, 0], pitch: 1.36 }, far: { foot: [0.03, 0], pitch: 1.36 }, drop: 0, lean: 0 },              // body rolled -1.36 rad about soles that stay flat
  tug: { near: { foot: [0.0, 0], pitch: 0 }, far: { foot: [0.2, 0.015], pitch: 0.25 }, drop: 0.04, lean: 0.32 },            // stopped dead by something behind, body still going
  lean_in: { near: { foot: [-0.03, 0] }, far: { foot: [0.03, 0] }, drop: 0.01, lean: 0.24 },
  step: { near: { foot: [-0.09, 0], pitch: -0.25 }, far: { foot: [0.12, 0.012], pitch: 0.2 }, drop: 0.012, lean: 0.05 },
  heave: { near: { foot: [0.17, 0], pitch: -0.35 }, far: { foot: [-0.07, 0] }, drop: 0.05, lean: -0.3 },              // pulling on a handle: lead heel dug in, body hung back
  kick: { near: { foot: [0.21, 0.06], pitch: -0.65 }, far: { foot: [0.02, 0] }, drop: 0.07, lean: -0.42 },
  bow: { near: { foot: [-0.02, 0] }, far: { foot: [0.03, 0] }, drop: 0.012, lean: 0.62 },                                  // a big theatrical bow from the hips
  crouch: { near: { foot: [-0.17, 0], pitch: -0.2 }, far: { foot: [0.19, 0] }, drop: 0.15, lean: 0.16 },                 // low and wide, ready to push off
  heels_out: { near: { foot: [0.27, 0.07], pitch: -0.5 }, far: { foot: [0.33, 0.11], pitch: -0.6 }, drop: 0.2, lean: -0.62, wob: 1 }, // both soles shot forward on soap, body falling back            // lead sole planted on a wall base at shin height, pushing off
  // seated kick on a slope: knee chambered, then the sole drives flat into the target
  sit_chamber: { near: { foot: [0.15, 0.085], pitch: 0.75 }, far: { foot: [0.23, 0], pitch: 0.45 }, drop: 0, lean: -0.2, seatY: 0.075 },
  sit_kick: { near: { foot: [0.29, 0.03], pitch: 1.2 }, far: { foot: [0.17, 0], pitch: 0.1 }, drop: 0, lean: -0.36, seatY: 0.075 },
  // Act 4: one knee on the floor; leaning the whole body back against a pull with both heels dug in; being towed (feet skating ahead, body hung back); bent over with straight legs
  kneel: { near: { foot: [-0.2, 0.012], pitch: -1.15 }, far: { foot: [0.17, 0] }, drop: 0.2, lean: 0.14 },
  dig: { near: { foot: [0.15, 0], pitch: 0.12 }, far: { foot: [0.27, 0], pitch: 0.12 }, drop: 0.085, lean: -0.46 },
  towed: { near: { foot: [0.06, 0] }, far: { foot: [0.21, 0], pitch: 0.1 }, drop: 0.06, lean: -0.3, wob: 0.6 },
  stoop: { near: { foot: [-0.05, 0] }, far: { foot: [0.08, 0] }, drop: 0.05, lean: 0.72 },
  back_off: { near: { foot: [-0.12, 0] }, far: { foot: [0.13, 0] }, drop: 0.035, lean: -0.2 },                              // edging away from something in front
  leap: { near: { foot: [-0.12, 0.12], pitch: -0.5 }, far: { foot: [0.13, 0.09], pitch: 0.25 }, drop: 0, lean: 0.14 },      // airborne: legs split
  lunge: { near: { foot: [-0.14, 0], pitch: -0.3 }, far: { foot: [0.06, 0] }, drop: 0.015, lean: 0.28 },                   // thrown forward over the lead foot
};
const mixLeg = (a: LegPose, b: LegPose, u: number): LegPose => ({ foot: [lerp(a.foot[0], b.foot[0], u), lerp(a.foot[1], b.foot[1], u)], pitch: lerp(a.pitch ?? 0, b.pitch ?? 0, u), ...(a.wall || b.wall ? { wall: lerp(a.wall ?? 0, b.wall ?? 0, u) } : {}) });
const keyed = (ks: { t: number; v: number }[] | undefined, t: number) => { if (!ks?.length) return 0; if (t <= ks[0].t) return ks[0].v; const i = keyedIndex(ks, t); if (i >= ks.length - 1) return ks[ks.length - 1].v; return lerp(ks[i].v, ks[i + 1].v, easeInOutCubic((t - ks[i].t) / (ks[i + 1].t - ks[i].t))); };
// front view: a forward reach is depth, not sideways -> hands come IN toward the body centre (negative = inward) and
// down to the work, so seated/working arms stay relaxed near the bench instead of flaring out
const ARMS_FRONT: Partial<Record<ArmPreset, [ArmPose, ArmPose]>> = { ...ARMS_FRONT3,
  wrench: [{ hand: [-0.085, -0.16], shape: "grip_prop", rot: 0.3, elbowDown: true }, { hand: [-0.095, -0.14], shape: "relaxed", rot: -0.55, elbowDown: true }], // wrench hand low at the part, other hand flat on the bench edge
  wrench_up: [{ hand: [-0.02, 0.0], shape: "grip_prop" }, { hand: [-0.03, -0.075], shape: "relaxed", rot: 1.2 }],
  water: [{ hand: [0.02, -0.12], shape: "grip_prop", rot: 0.2 }, { hand: [0.03, -0.2], shape: "relaxed" }],
  hold_front: [{ hand: [-0.01, -0.12], shape: "grip_prop", rot: -0.4 }, { hand: [0.04, -0.235], shape: "relaxed" }],
  clipboard: [{ hand: [-0.01, -0.12], shape: "grip_prop", rot: -0.6 }, { hand: [-0.02, -0.13], shape: "point", rot: -0.3 }],
  cook: [{ hand: [0.0, -0.13], shape: "grip_prop" }, { hand: [0.02, -0.19], shape: "relaxed" }],
  brace_walls: [{ hand: [0.112, 0.0], shape: "open_talk", flat: true }, { hand: [0.112, 0.025], shape: "open_talk", flat: true }],
  balance: [{ hand: [0.22, 0.0], shape: "open_talk" }, { hand: [0.22, 0.02], shape: "open_talk" }],
  flail: [{ hand: [0.2, 0.1], shape: "wave" }, { hand: [0.2, 0.12], shape: "wave" }],
  belly: [{ hand: [-0.045, -0.165], shape: "relaxed", rot: 0.9, elbowDown: true }, { hand: [-0.03, -0.15], shape: "relaxed", rot: -0.9, elbowDown: true }],
  cheer: [{ hand: [0.17, 0.2], shape: "wave" }, { hand: [0.17, 0.2], shape: "wave" }], cheer_one: [{ hand: [0.17, 0.2], shape: "fist" }, { hand: [0.03, -0.21], shape: "fist" }],
  arms_crossed: [{ hand: [-0.12, -0.115], shape: "relaxed", rot: 0.2 }, { hand: [-0.12, -0.13], shape: "relaxed", rot: -0.2 }], cover_mouth: [{ hand: [-0.06, 0.05], shape: "relaxed", rot: -0.4 }, { hand: [-0.03, -0.14], shape: "relaxed" }], phone: [{ hand: [-0.02, -0.075], shape: "grip_prop", rot: -0.5 }, { hand: [0.05, -0.235], shape: "relaxed" }],
  rub_eyes: [{ hand: [-0.045, 0.185], shape: "fist", rot: 0.3 }, { hand: [-0.045, 0.185], shape: "fist", rot: 0.3 }],
  hip_rest: [{ hand: [0.05, -0.215], shape: "relaxed", soft: 0.4 }, { hand: [0.04, -0.225], shape: "relaxed" }], // hands at the hip sides, slightly out
};
const armsOf = (p: ArmPreset, front: boolean) => (STYLE.hands && (front ? NATURAL_FRONT : NATURAL_SIDE)[p]) || (front && ARMS_FRONT[p]) || ARMS[p];
export const armPoseOf = (p: ArmPreset, front = false): [ArmPose, ArmPose] => armsOf(p, front);
/** a raised hand that really waves (natural hands): the forearm sweeps, the wrist lags it, and the whole swing lies far enough out that the fingers never touch the cheek. e = 0..1 how far it is raised */
export const waveHand = (a: ArmPose, t: number, e: number): ArmPose => { const w = Math.sin(2 * Math.PI * 2.2 * t), wl = Math.sin(2 * Math.PI * 2.2 * (t - 0.06)); return { ...a, hand: [a.hand[0] + (0.032 + 0.032 * w) * e, a.hand[1] + 0.012 * Math.abs(w) * e], rot: (a.rot ?? 0) + 0.4 * wl * e }; };
const DRIBBLE_HAND: ArmPose = { hand: [0.2, -0.13], shape: "open_talk", rot: -1.45 }; // palm pushing down on top of the ball
const lerpArm = (a: ArmPose, b: ArmPose, u: number, e?: EaseName): ArmPose => ({ hand: arc2(a.hand, b.hand, u, 0.22, (x) => easeBy(e, x)), shape: u < 0.5 ? a.shape : b.shape, rot: lerp(a.rot ?? 0, b.rot ?? 0, easeBy(e, u)), soft: lerp(a.soft ?? 0, b.soft ?? 0, u), elbowDown: (u < 0.5 ? a : b).elbowDown, flat: (u < 0.5 ? a : b).flat, aim: a.aim !== undefined && b.aim !== undefined ? lerp(a.aim, b.aim, easeBy(e, u)) : (u < 0.5 ? a : b).aim, cradle: lerp(a.cradle ?? 0, b.cradle ?? 0, easeBy(e, u)) || undefined, elbowFwd: (u < 0.5 ? a : b).elbowFwd, over: (u < 0.5 ? a : b).over });

const keyedIndex = (keys: { t: number }[], t: number) => { let i = 0; for (let j = 0; j < keys.length; j++) if (t >= keys[j].t) i = j; return i; };
// world path (eased between keys; linear in the middle of long locomotion segments so gait speed stays constant)
export const pathAt = (path: PathKey[], t: number): [number, number, number] => {
  if (path.length === 1 || t <= path[0].t) return path[0].p; const i = keyedIndex(path, t); if (i >= path.length - 1) return path[path.length - 1].p;
  const a = path[i], b = path[i + 1], r = clamp01((t - a.t) / (b.t - a.t));
  const u = a.ease === "out" ? 1 - (1 - r) * (1 - r) : a.ease === "in" ? r * r : a.ease === "inout" ? easeInOutCubic(r) : r; // "out" starts at 2x the mean speed
  return [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)];
};
const moving = (path: PathKey[], t: number) => { const a = pathAt(path, t), b = pathAt(path, t + 0.05); return Math.hypot(b[0] - a[0], b[2] - a[2]) > 1e-4; };

// gait phase locked to ground travel: cadence is the nominal 24 f (walk) / 14 f (run) stride; when the speed would need a
// stride longer than the cap, cadence rises instead (worldSpeed = 2 * strideLength / strideDuration * duty), so the
// stance foot never skates. Integrated numerically from the path start (pure, deterministic, ~360 samples max).
const A_CAP = { walk: 0.1, run: 0.16 } as const, DUTY = { walk: 0.6, run: 0.38 } as const;
const speedAt = (path: PathKey[], t: number) => { const a = pathAt(path, t - 0.02), b = pathAt(path, t + 0.02); return Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.04; };
const phaseRate = (v: number, m: "walk" | "run", Hm: number) => (v < 0.04 ? 0 : Math.max(30 / STRIDE_F[m], (v * DUTY[m]) / (2 * A_CAP[m] / 0.92 * Hm)));
export const gaitPh = (path: PathKey[], t: number, m: "walk" | "run", Hm: number) => {
  const t0 = path[0].t; if (t <= t0) return 0; const n = Math.ceil((t - t0) * 60), dt = (t - t0) / n; let ph = 0;
  for (let i = 0; i < n; i++) ph += phaseRate(speedAt(path, t0 + (i + 0.5) * dt), m, Hm) * dt;
  return ph;
};

// syllables: holds of 3-6 frames, varied openness, short closed gaps (no metronome flapping)
export const syllable = (t: number, seed: number) => { let t0 = 0, k = 0; while (k < 4000) { const d = (3 + Math.floor(hash(seed + k * 1.7) * 4)) / 30; if (t < t0 + d) break; t0 += d; k++; }
  const h = hash(seed * 3.1 + k); return h < 0.22 ? 0.05 : 0.35 + 0.65 * hash(seed + k * 9.3); };

export type ActorState = { pose: Pose2D; pos: [number, number, number]; floor: number; roll?: number; hide?: boolean; grip?: [number, number]; // in a car seat: how far the near / far hand is on the wheel (seat3.ts)
  tilt?: number; gslope?: number }; // on a `ground` surface: body tilt (rad, a seated body lies along the slope) and the local slope (m down per m of +x) for its shadow
export function resolveActor(tr: ActorTrack, t: number, o: ResolveOpts = {}): ActorState {
  const seed = tr.seed ?? (tr.id === "son" ? 3 : tr.id === "mother" ? 11 : tr.id === "father" ? 23 : 31 + Math.floor(hash(tr.id.split("").reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7) % 9973) * 97));
  const keys = tr.keys.length ? tr.keys : [{ t: 0 }];
  const i = keyedIndex(keys, t), k = keys[i], prev = keys[Math.max(0, i - 1)];
  const trn = k.tr ?? F(6), u = i === 0 ? 1 : clamp01((t - k.t) / trn);
  // sticky values (hold until changed)
  const sticky = <K extends keyof ActorKey>(name: K, upto = i): ActorKey[K] | undefined => { for (let j = upto; j >= 0; j--) if (keys[j][name] !== undefined) return keys[j][name]; return undefined; };
  const view = (sticky("view") ?? "three_quarter") as View, facing = (sticky("facing") ?? 1) as 1 | -1;
  const hold3 = isProp3(tr.prop) ? (HOLD3[tr.prop] as ArmPreset) : undefined; // a kit 3 prop brings its own hold until the arms are keyed
  const armsNow = (sticky("arms") ?? hold3 ?? "relaxed") as ArmPreset, armsPrev = (sticky("arms", Math.max(0, i - 1)) ?? hold3 ?? "relaxed") as ArmPreset;
  const exprNow = sticky("expr") ?? "calm", exprPrev = sticky("expr", Math.max(0, i - 1)) ?? "calm";
  let fs: FaceState = face(EXPR[u < 0.5 ? exprPrev : exprNow]);
  // blush: numeric keys interpolate (progressive)
  const ramp = (name: "blush" | "glow") => { const now = (sticky(name) as number | undefined) ?? 0, pv = (sticky(name, Math.max(0, i - 1)) as number | undefined) ?? 0; return lerp(pv, now, easeInOutCubic(k[name] !== undefined ? u : 1)); };
  fs.blush = Math.max(fs.blush, ramp("blush")); // preset blush (e.g. flustered ticks) is a floor; keyed ramps can go above it
  if (k.lid !== undefined) fs.lid = k.lid;
  // gaze + head tilt glide to their new key (eased over the key's tr) instead of snapping
  const lk = sticky("look") as P2 | undefined, lkP = sticky("look", Math.max(0, i - 1)) as P2 | undefined, lu = k.look !== undefined && !o.acting ? easeBy(k.ease, u) : 1;
  if (lk) fs.look = lkP && lu < 1 ? [lerp(lkP[0], lk[0], lu), lerp(lkP[1], lk[1], lu)] : lk;
  const tiltNow = (sticky("tilt") as number | undefined) ?? 0, tiltPrev = (sticky("tilt", Math.max(0, i - 1)) as number | undefined) ?? 0, headTilt = lerp(tiltPrev, tiltNow, k.tilt !== undefined ? easeBy(k.ease, u) : 1);
  // eye-dart: 4 frames before a facing/view change the pupils already move toward the new side
  const nxt = keys[i + 1]; if (o.acting) { if (nxt?.look && t >= nxt.t - F(3) - 1e-6) fs.look = nxt.look; } /* eyes leave 3 frames early and jump; the turn itself is in fluid3.ts */ else if (!tr.calm && nxt && (nxt.facing !== undefined && nxt.facing !== facing || nxt.view !== undefined && nxt.view !== view) && t > nxt.t - F(4)) fs.look = [nxt.facing !== undefined && nxt.facing !== facing ? -0.9 : 0.6, 0];
  // talk syllables
  const talking = (tr.talk ?? []).some(([a, b]) => t >= a && t < b);
  // lip-sync drives the MOUTH ONLY: vowels never pull surprise brows or wide eyes mid-sentence (brows held level, lids relaxed)
  if (talking) { const o = syllable(t, seed); if (fs.mouth !== "laugh_wide") { fs = { ...fs, mouth: "talk_open_d", open: o }; }
    const calmB = (b: FaceState["browA"]) => (b ? { ...b, h: Math.min(b.h, 0.025), tilt: Math.max(-0.08, Math.min(0.08, b.tilt)), arch: Math.min(b.arch, 0.4) } : b);
    fs = { ...fs, browA: calmB(fs.browA), browB: calmB(fs.browB), shock: 0 };
    if (fs.eyes === "wide_glossy") fs = { ...fs, eyes: "half_lid", lid: 0.4 }; else if (fs.eyes === "half_lid") fs = { ...fs, lid: Math.max(fs.lid, 0.4) }; }
  // blinks (skip when eyes are closed arcs or wide shock)
  if (fs.eyes === "half_lid" || fs.eyes === "skeptical_skew") {
    fs.blink = o.acting ? 0 : tr.calm ? blinkAt(t / 2.6, seed) : blinkAt(t, seed); // extras: ~1 blink / 8-12 s
    for (const b0 of tr.blinks ?? []) { const v = (t - b0) / F(5); if (v >= 0 && v <= 1) fs.blink = Math.max(fs.blink, v < 0.4 ? v / 0.4 : 1 - (v - 0.4) / 0.6); } // crisp keyed blink
  }
  // arms (curved arc transition between presets)
  const inCar = sticky("stance") === "drive" && (tr.mode ?? "stand") === "stand"; // the body faces the road, the view key turns the head only
  const front = view === "front" && !inCar, viewPrev = (sticky("view", Math.max(0, i - 1)) ?? "three_quarter") === "front" && !inCar, armsFor = (name: ArmPreset, fr: boolean) => (inCar && name === "relaxed" ? LAP3 : armsOf(name, fr));
  let [an, af] = armsFor(armsNow, front);
  if (o.acting) { // one hand leads, the other follows later and a little smaller
    const small = (a: ArmPose, z: number): ArmPose => (z === 1 ? a : { ...a, hand: [a.hand[0] * z, -0.235 + (a.hand[1] + 0.235) * z] }), pair = (name: ArmPreset, fr: boolean, i0: number): [ArmPose, ArmPose] => { const [n, f] = armsFor(name, fr), w = twoHands(seed + i0 * 3.1, FREE_ARMS.has(name)); return [n.shape === "relaxed" ? n : small(n, w.near.size), f.shape === "relaxed" ? f : small(f, w.far.size)]; };
    const from = (name: "arms", upto: number) => { for (let j = upto; j >= 0; j--) if (keys[j][name] !== undefined) return j; return 0; }, iNow = from("arms", i), W = twoHands(seed + iNow * 3.1, FREE_ARMS.has(armsNow)); [an, af] = pair(armsNow, front, iNow);
    const uh = (lag: number) => (i === 0 ? 1 : clamp01((t - k.t - lag) / trn)); if (armsPrev !== armsNow || viewPrev !== front) { const [pn, pf] = pair(armsPrev, viewPrev, from("arms", Math.max(0, i - 1))), un = uh(W.near.lag), uf = uh(W.far.lag); if (un < 1) an = lerpArm(pn, an, un, k.ease); if (uf < 1) af = lerpArm(pf, af, uf, k.ease); }
  } else if (u < 1 && (armsPrev !== armsNow || viewPrev !== front)) { const [pn, pf] = armsFor(armsPrev, viewPrev); an = lerpArm(pn, an, u, k.ease); af = lerpArm(pf, af, u, k.ease); }
  // locomotion: planted feet. Stride amplitude from the path speed projected on the billboard (the stance foot slides back
  // exactly as fast as the ground under the plane), phase locked to travel distance, hip height = designed bob
  // (contact -> down -> passing -> up) but never higher than the stance legs reach (straight leg at heel contact).
  const mode = tr.mode ?? "stand", loco = mode === "walk" || mode === "run", mov = loco && moving(tr.path, t) && !(tr.hop && t > tr.hop.t0 && t < tr.hop.t1);
  let legNear: LegPose = { foot: [-0.012, 0] }, legFar: LegPose = { foot: [0.025, 0] }, lean = 0, hipDrop = 0, sy = 1, y = 0, ox = 0, seatY: number | undefined;
  const Hm = WORLD_FIG_H * (o.scale ?? 1), hipY = o.hipY ?? 0.365, legL = (o.leg ?? 0.33), ank = o.ank ?? 0.034; // per-build ankle height: a chunky sneaker (teen/kid) still lands on a straight leg
  let dribbleS = -1, stopS = -1, catchU = 0;
  const gait = (tg: number) => {
    const run = mode === "run", m = run ? "run" : "walk", duty = DUTY[m], lift = run ? 0.1 : 0.045;
    const pA = pathAt(tr.path, tg - 0.02), pB = pathAt(tr.path, tg + 0.02), vx = (pB[0] - pA[0]) / 0.04, vz = (pB[2] - pA[2]) / 0.04, v = Math.hypot(vx, vz);
    let proj = 1; if (o.cam) { const yaw = Math.atan2(o.cam[0] - pA[0], o.cam[1] - pA[2]); proj = Math.max(0.3, Math.abs((vx * Math.cos(yaw) - vz * Math.sin(yaw)) / (v || 1))); }
    const rate = phaseRate(v, m, Hm) || 30 / STRIDE_F[m], A = Math.min(A_CAP[m], (v * duty) / (2 * rate * Hm) * proj);
    const ph = gaitPh(tr.path, tg, m, Hm);
    const foot = (u0: number): LegPose & { st: boolean; s: number } => { const u = frac(u0);
      if (u < duty) { const s = u / duty; return { foot: [A - 2 * A * s, 0], pitch: s < 0.15 ? 0.18 * (1 - s / 0.15) : 0, st: true, s }; }
      const s = (u - duty) / (1 - duty); return { foot: [-A + 2 * A * (0.5 - 0.5 * Math.cos(Math.PI * s)), lift * Math.sin(Math.PI * s) * (run ? 1 : 0.9)], pitch: lerp(-0.3, 0.18, s) - (run ? 0.3 * Math.sin(Math.PI * s) : 0), st: false, s }; };
    const fN = foot(ph), fF = foot(ph + 0.5);
    // hip: designed bob, clamped so every stance foot that is not peeling off still reaches the ground with a straight leg
    const reachH = (f: { foot: P2 }) => Math.sqrt(Math.max(0, legL * legL * 0.998 - f.foot[0] * f.foot[0])) + ank;
    let hipH = hipY + cyc(BOB[m], frac(2 * ph));
    for (const f of [fN, fF]) if (f.st && f.s < 0.8) hipH = Math.min(hipH, reachH(f));
    // stance foot that can no longer reach (late stance, hip up) peels off: heel lifts, toe stays planted
    const peel = (f: LegPose & { st: boolean; s: number }): LegPose => { if (!f.st) return f; const need = hipH - reachH(f); if (need <= 0) return f;
      return { foot: [f.foot[0], need * 0.6], pitch: (f.pitch ?? 0) - Math.min(0.55, need * 14) }; };
    let fy = 0; if (run && !fN.st && !fF.st) { const q = frac(2 * ph), fl = clamp01((q - duty * 2 + 1) / (2 - duty * 2)); fy = Hm * 0.03 * Math.sin(Math.PI * fl); } // flight: whole body up
    return { legNear: peel(fN), legFar: peel(fF), hipDrop: Math.max(0, hipY - hipH), y: fy, A, ph, run };
  };
  // the instant the path stops (or a locomotion actor is between moves): settle from the last gait pose to a stand
  const lastMoveT = (() => { if (!loco) return -1; let tt = -1; for (const pk of tr.path) if (pk.t <= t) tt = pk.t; return tt > tr.path[0].t ? tt : -1; })();
  if (mov) {
    const g = gait(t), run = g.run; legNear = g.legNear; legFar = g.legFar; hipDrop = g.hipDrop; y = g.y; if (tr.backstep) { const bk = (f: LegPose): LegPose => ({ foot: [-f.foot[0], f.foot[1]], pitch: 0.5 * (f.pitch ?? 0) }); legNear = bk(legNear); legFar = bk(legFar); }
    lean = run ? 0.244 : tr.backstep ? -0.12 : 0.035; // 14 deg run lean; walk: a slight forward intent, never a stoop
    // arm counter-swing: each free arm swings opposite to its own leg (walk: relaxed, soft elbow on the forward swing;
    // run: bent fists). Arms that rest on a prop keep their pose with a gentle sympathetic sway.
    const sw = (f: LegPose) => -(f.foot[0] / Math.max(1e-3, g.A));
    // a keyed hold on the ball (gather) while still running wins over the run fists: no free hand floating by the ribs
    const heldBall = run && tr.prop === "basketball" && armsNow !== "relaxed" && (!tr.ballRelease || t < tr.ballRelease);
    const swingArm = (cur: ArmPose, f: LegPose): ArmPose => { const w = sw(f) * (o.acting ? stepVary(g.ph, seed, f === legFar) : 1);
      if (run && !tr.armsRun) return { hand: [0.05 + 0.12 * w, -0.145 + 0.045 * w], shape: "fist" };
      if (cur.shape === "relaxed" && cur.hand[1] < -0.19) return { hand: [cur.hand[0] - 0.01 + 0.085 * w, -0.226 + 0.018 * Math.max(0, w)], shape: "relaxed", soft: 0.35 + 0.65 * Math.max(0, w) };
      if (cur.shape === "relaxed") return { ...cur, hand: [cur.hand[0] + 0.03 * w, cur.hand[1] + 0.008 * Math.abs(w)] };
      return { ...cur, hand: [cur.hand[0] + 0.008 * w, cur.hand[1] + 0.006 * Math.abs(w)] }; };
    let sN = swingArm(an, legNear); const sF = swingArm(af, legFar);
    if (tr.dribble && t >= tr.dribble[0] && t < tr.dribble[1]) { // one bounce per stride, synced to the gait; ball back in the hand at t1
      const m = run ? "run" : "walk"; dribbleS = frac(g.ph - gaitPh(tr.path, tr.dribble[1], m, Hm) + 1e-6);
      sN = DRIBBLE_HAND; }
    else if (run && tr.prop === "basketball" && (!tr.ballRelease || t < tr.ballRelease)) sN = { hand: [0.16, -0.08], shape: "open_talk", rot: -1.2 };
    if (heldBall && !(tr.dribble && t < tr.dribble[1])) { // gather: both hands blend in from what the run showed (dribble hand on top of the ball)
      const [hn, hf] = armsFor(armsNow, front), caught = !!tr.dribble && Math.abs(k.t - tr.dribble[1]) < 0.05;
      an = u < 1 ? lerpArm(caught ? DRIBBLE_HAND : sN, hn, u, k.ease) : hn; af = u < 1 ? lerpArm(sF, hf, u, k.ease) : hf;
      if (caught && u < 1) catchU = 1 - easeBy(k.ease, u); }
    else { an = sN; af = sF; }
  } else if (lastMoveT >= 0 && t - lastMoveT < 0.3) { // stop: feet settle under the hips, hip rises back over 0.3 s
    stopS = t - lastMoveT; const g = gait(lastMoveT - 1e-3), e = smooth(stopS / 0.3);
    const mix = (a: LegPose, b: LegPose): LegPose => ({ foot: [lerp(a.foot[0], b.foot[0], e), lerp(a.foot[1], b.foot[1], e) + 0.03 * Math.sin(Math.PI * e) * (a.foot[1] > 0.005 ? 1 : 0)], pitch: lerp(a.pitch ?? 0, b.pitch ?? 0, e) });
    legNear = mix(g.legNear, legNear); legFar = mix(g.legFar, legFar); hipDrop = lerp(g.hipDrop, 0, e); lean = lerp(g.run ? 0.244 : 0.035, 0, e);
  } else if (lastMoveT >= 0) stopS = t - lastMoveT;
  // living holds: lively wave, wrist-turning tool work
  if (armsNow === "wave" && armsOf("wave", front)[1].shape === "wave") af = waveHand(af, tr.wavePh !== undefined ? tr.wavePh / 2.2 : t, smooth(u * 1.4)); // natural hands wave with the far hand: that one moves, the other one hangs still
  else if (armsNow === "wave") { // forearm sweeps, the wrist lags it (overlapping action), fades in with the raise: never a frozen hand
    const e = smooth(u * 1.4), w = Math.sin(2 * Math.PI * 2.2 * t), wl = Math.sin(2 * Math.PI * 2.2 * (t - 0.06));
    an = { ...an, hand: [an.hand[0] + 0.035 * w * e, an.hand[1] + 0.012 * Math.abs(w) * e], rot: (an.rot ?? 0) + 0.45 * wl * e }; }
  if (armsNow === "hold_wave") { const e = smooth(u * 1.4), w = Math.sin(2 * Math.PI * 1.9 * t), wl = Math.sin(2 * Math.PI * 1.9 * (t - 0.07)); af = { ...af, hand: [af.hand[0] + 0.03 * w * e, af.hand[1] + 0.01 * Math.abs(w) * e], rot: (af.rot ?? 0) + 0.4 * wl * e }; } // the same living wave with the far hand
  const pourOn = tr.pour && t >= tr.pour[0] && t < tr.pour[1], pourW = pourOn ? Math.sin(2 * Math.PI * 1.1 * (t - tr.pour![0])) * smooth((t - tr.pour![0]) / 0.3) * smooth((tr.pour![1] - t) / 0.3) : 0;
  if (pourOn) an = { ...an, hand: [an.hand[0] + 0.006 * pourW, an.hand[1] - 0.008 * Math.abs(pourW)], rot: (an.rot ?? 0) + 0.12 * pourW };
  const wristOn = tr.wrist && t >= tr.wrist[0] && t < tr.wrist[1], wristW = wristOn ? Math.sin(2 * Math.PI * 1.1 * (t - tr.wrist![0])) * smooth((t - tr.wrist![0]) / 0.25) : 0; // slow ratchet turn
  if (wristOn) an = { ...an, hand: [an.hand[0] + 0.012 * wristW, an.hand[1] + 0.008 * Math.abs(wristW)] };
  const stNow = sticky("stance") as Stance | undefined; let seatW = mode === "seated" ? 1 : 0; // seatW: how much of the pose rests on the seat (1) instead of the soles (0)
  if (stNow && !mov) { // eased blend from the previous stance (8 frames unless the key says otherwise) + balance wobble
    const st = (q: Stance) => (q === "drive" ? { ...STANCES.drive, ...seatLegs(Hm, legL, ank), seatY: SEAT3.hip / Hm } : STANCES[q]), A = st((sticky("stance", Math.max(0, i - 1)) as Stance | undefined) ?? (STYLE.hands && i > 0 && mode === "stand" ? "stand" : stNow)), B = st(stNow), e = k.stance !== undefined ? easeBy(k.ease, u) : 1; seatW = lerp(A.seatY === undefined ? 0 : 1, B.seatY === undefined ? 0 : 1, e);
    const w = (B.wob ?? 0) * e, s1 = Math.sin(2 * Math.PI * 1.7 * t + seed), s2 = Math.sin(2 * Math.PI * 2.3 * t + seed * 1.7);
    legNear = mixLeg(A.near, B.near, e); legFar = mixLeg(A.far, B.far, e); lean = lerp(A.lean, B.lean, e) + 0.07 * w * s1; hipDrop = lerp(A.drop, B.drop, e) + 0.008 * w * s2;
    ox = lerp(A.ox ?? 0, B.ox ?? 0, e);
    if (w) { legNear = { ...legNear, foot: [legNear.foot[0] + 0.02 * w * s2, 0] }; legFar = { ...legFar, foot: [legFar.foot[0] + 0.025 * w * s1, 0] }; }
    if (A.seatY !== undefined || B.seatY !== undefined) hipDrop += hipY - lerp(A.seatY ?? hipY, B.seatY ?? hipY, e); // whole body goes down onto the seat
  }
  if (armsNow === "flail" || armsNow === "balance") { const am = (armsNow === "flail" ? 1 : 0.28) * smooth(u * 1.4), q = 2 * Math.PI * 1.9 * t + seed; // counter-rotating windmill, wrists lag
    an = { ...an, hand: [an.hand[0] + 0.05 * am * Math.cos(q), an.hand[1] + 0.09 * am * Math.sin(q)], rot: (an.rot ?? 0) + 0.3 * am * Math.sin(q - 0.7) };
    af = { ...af, hand: [af.hand[0] - 0.05 * am * Math.cos(q + 0.9), af.hand[1] + 0.09 * am * Math.sin(q + 2.4)], rot: (af.rot ?? 0) - 0.3 * am * Math.sin(q + 1.7) }; }
  if (mode === "seated") { seatY = 0.26; legNear = { foot: [0.2, 0] }; legFar = { foot: [0.23, 0] }; }
  if (tr.jump) {
    const J: JumpSpec = { crouch: tr.jump.crouch, air: tr.jump.air, height: tr.jump.height }, js = jumpState(t - tr.jump.t, J);
    const pre = { legNear, legFar, hipDrop, lean }; // the run / settle pose the crouch grows out of (no pop at the crouch start)
    if (js.phase !== "pre") { sy = js.sy; hipDrop = 0.075 * js.crouch; y = js.y; lean = js.phase === "crouch" ? 0.12 * js.crouch : js.phase === "air" ? -0.05 : 0.06 * js.crouch;
      if (js.phase === "air") { legNear = { foot: [0.07, 0.13], pitch: -0.55 }; legFar = { foot: [-0.09, 0.04], pitch: 0.35 }; lean = -0.13; } // asymmetric tuck, arched back
      if (js.phase === "crouch" || js.phase === "land") { legNear = { foot: [-0.03, 0] }; legFar = { foot: [0.05, 0] }; }
      if (js.phase === "crouch") { const e = js.crouch, mx = (a: LegPose, b: LegPose): LegPose => ({ foot: [lerp(a.foot[0], b.foot[0], e), lerp(a.foot[1], b.foot[1], e)], pitch: lerp(a.pitch ?? 0, b.pitch ?? 0, e) });
        legNear = mx(pre.legNear, legNear); legFar = mx(pre.legFar, legFar); hipDrop = Math.max(hipDrop, pre.hipDrop * (1 - e)); lean = lerp(pre.lean, lean, e); } }
  }
  const base = pathAt(tr.path, t), pos: [number, number, number] = [base[0] - ox * facing * Hm, base[1] + y, base[2]];
  // a named surface: the body goes to the real height under it, each sole to the height under that sole, a seated body along the chord
  // seat -> soles. `d` = metres to screen right along the billboard plane, so what is drawn and what is stood on always agree.
  const G = tr.ground ? GROUNDS[tr.ground] : undefined; let tilt = 0, gfloor = 0, gslope = 0;
  if (G) {
    const yaw = o.cam ? Math.atan2(o.cam[0] - pos[0], o.cam[1] - pos[2]) : 0, cy = Math.cos(yaw), sz = Math.sin(yaw), g = (d: number) => G(pos[0] + d * cy, pos[2] - d * sz), g0 = gfloor = g(0);
    const hop = tr.hop, hu = hop ? (t - hop.t0) / (hop.t1 - hop.t0) : -1, air = hop && hu > 0 && hu < 1;
    if (air) { const a = pathAt(tr.path, hop.t0), b = pathAt(tr.path, hop.t1), ya = G(a[0], a[2]), yb = G(b[0], b[2]), hi = hop.h + Math.max(ya, yb) - lerp(ya, yb, 0.5); pos[1] = base[1] + lerp(ya, yb, hu) + 4 * hi * hu * (1 - hu); }
    else { pos[1] += g0; gslope = (G(pos[0] - 0.05, pos[2]) - G(pos[0] + 0.05, pos[2])) / 0.1;
      const dy = (f: LegPose) => g(facing * f.foot[0] * Hm) - g0, dn = dy(legNear), df = dy(legFar), reach = facing * Math.max(0.05, Math.abs(legNear.foot[0]), Math.abs(legFar.foot[0])) * Hm;
      tilt = seatW * Math.atan((g(reach) - g0) / reach);
      const w = 1 - seatW, on = (f: LegPose, h: number): LegPose => { const d = facing * f.foot[0] * Hm, sl = Math.atan((g(d + 0.03) - g(d - 0.03)) / 0.06); return { ...f, foot: [f.foot[0], f.foot[1] + (w * h) / Hm], pitch: (f.pitch ?? 0) + w * facing * sl }; };
      if (w > 0) { legNear = on(legNear, dn); legFar = on(legFar, df); hipDrop += (w * Math.max(0, -Math.min(dn, df))) / Hm; } }
  }
  // props
  let prop: PropState | undefined;
  if (tr.prop === "basketball" && (!tr.ballRelease || t < tr.ballRelease)) prop = { kind: "basketball", hand: "near", spin: t * 2, dribble: dribbleS >= 0 ? dribbleS : undefined, catchU: catchU > 0 ? catchU : undefined,
    toFar: armsNow === "shoot_ball" ? easeBy(k.ease, u) : armsPrev === "shoot_ball" && u < 1 ? 1 - easeBy(k.ease, u) : undefined };
  if (tr.prop === "watering_can") prop = { kind: "watering_can", hand: "near", pour: armsNow === "water" ? (-0.55 - 0.12 * pourW) * easeBy(k.ease, u) : armsPrev === "water" ? -0.55 * (1 - easeBy(k.ease, u)) : 0 };
  if (tr.prop === "wrench") prop = { kind: "wrench", hand: "near", rot: (front ? 0.06 : armsNow === "wrench_up" ? -1.9 : -1.2) + (front ? 0.17 : 0.45) * wristW }; // front: angled forward-down at the part
  if (tr.prop === "basket") prop = { kind: "basket", hand: "near" };
  if (tr.prop === "pointer") prop = { kind: "pointer", hand: "near", rot: armsNow === "pointer" ? -0.35 : -1.3 };
  if (tr.prop === "pan_spatula") prop = { kind: "pan_spatula", hand: "near", rot: armsNow === "cook" ? -0.1 + 0.08 * Math.sin(t * 9) * (talking ? 0 : 1) : 0.9 };
  if (tr.prop === "clipboard" || tr.prop === "book_notebook" || tr.prop === "tray" || tr.prop === "coffee_cup" || tr.prop === "duct_tape") prop = { kind: tr.prop, hand: "near" };
  if (tr.prop === "phone" || tr.prop === "pennant" || tr.prop === "cheer_sign" || tr.prop === "notebook_open" || tr.prop === "pen" || tr.prop === "phone_film" || tr.prop === "thermos") prop = { kind: tr.prop, hand: "near" };
  if (tr.prop === "scrap" || tr.prop === "sam_notebook") prop = { kind: tr.prop, hand: "near" };
  if (tr.prop === "groceries") prop = { kind: "groceries", hand: "near" };
  if (tr.prop === "brick_bag") prop = { kind: "brick_bag", hand: "near", rot: 0.09 * Math.sin(2 * Math.PI * 0.8 * t) }; // heavy pendulum
  if (isProp3(tr.prop)) prop = { kind: tr.prop, hand: tr.propHand ?? (FAR_ARM3.has(HOLD3[tr.prop]) ? "far" : "near"), rot: tr.propRot ?? 0, ...(tr.pageTurns ? { turn: tr.pageTurns.reduce((a, q) => (t >= q && t <= q + 0.42 ? smooth((t - q) / 0.42) : a), -1) } : {}) };
  if (tr.propOff !== undefined && t >= tr.propOff) prop = undefined;
  // follow-through: hair tuft / scarf / ribbon / drawstrings respond to body travel + hip motion
  const drive = (s: number) => { const p = pathAt(tr.path, s); return (p[0] * 0.6 + p[2] * 0.4) * facing; };
  const fv = follow(drive, t); let fh = clamp01(Math.abs(fv * 0.6)) * Math.sign(fv || 1);
  // overlapping action on stops and landings: hair tufts, bun ribbon, scarf tail and drawstrings swing on, then settle
  // with 1-2 damped bounces (pure function of the time since the event)
  if (stopS >= 0) fh += 0.55 * settle(stopS) * (mode === "run" ? 1.4 : 1);
  if (tr.jump) { const land = t - (tr.jump.t + tr.jump.crouch + tr.jump.air); fh += 0.6 * settle(land, 2.8, 0.3);
    const take = t - (tr.jump.t + tr.jump.crouch); if (take > 0 && land < 0) fh -= 0.35 * smooth(take / 0.15); }
  if (mov) fh += 0.12 * Math.sin(2 * Math.PI * 2 * (t * 30 / STRIDE_F[mode === "run" ? "run" : "walk"]) - 0.6); // bob jiggle (lags the hip)
  fh = Math.max(-1.2, Math.min(1.2, fh));
  const airTilt = tr.jump && jumpState(t - tr.jump.t, { crouch: tr.jump.crouch, air: tr.jump.air, height: tr.jump.height }).phase === "air" ? -0.14 : 0; // chin up toward the rim
  // v2 head turn: on a view change the HEAD eases through the in-between angles over the key's transition (reference: ~8
  // frames, features slide across the head on ones) while the body holds its discrete view
  const vPrev = (sticky("view", Math.max(0, i - 1)) ?? "three_quarter") as View;
  const headK = STYLE.name === "v2" && k.view !== undefined && vPrev !== view && u < 1 ? lerp(viewK(vPrev), viewK(view), easeInOutCubic(u)) : undefined;
  const br = STYLE.name === "v2" && (tr.breathe ?? (mode === "stand" || mode === "seated")) && !tr.jump && !o.acting ? breathe(t, seed) : 0;
  if (br) sy *= 1 + br;
  const pose: Pose2D = { ...POSE_DEFAULT, view, facing, t, lean, sy, hipDrop, seatY, head: { tilt: headTilt + airTilt, dy: br * 0.35 }, headK,
    armNear: an, armFar: af, legNear, legFar, face: fs, prop, follow: { hair: -fh, tail: -fh * 1.25 }, sneakerGlow: ramp("glow"), gloves: tr.gloves, ox: ox || undefined };
  if (inCar) { pose.headK = headK ?? viewK(view); pose.view = "side_profile"; }
  if (armsNow === "rub_eyes") pose.armsOver = true;
  if (inCar && !tr.pack) pose.packOff = true; // nobody drives with a backpack on
  if (tr.pack) { const off = tr.pack.off !== undefined && t >= tr.pack.off && !(tr.pack.on !== undefined && t >= tr.pack.on); pose.packOff = off; // strap bounce: lags the body, bigger while moving
    pose.packDy = off ? 0 : (stNow === "skate" || mov ? 0.009 : 0.003) * Math.sin(2 * Math.PI * (mov ? 2.5 : 1.7) * t + seed - 0.9);
    if (!off && tr.pack.slip !== undefined && t >= tr.pack.slip) { const q = t - tr.pack.slip; pose.packDy = (pose.packDy ?? 0) - 0.085 * (1 - Math.exp(-q * 16) * Math.cos(q * 22)); } } // drops, overshoots, hangs
  if (tr.onHead) { const q = tr.onHead.filter((o) => t >= (o.t0 ?? -1) && t < (o.t1 ?? 1e9)).map((o) => o.kind); if (q.length) pose.onHead = q; }
  if (tr.back) { pose.back = true; pose.view = "front"; pose.headK = undefined; }
  if (tr.coat) pose.coat = { k: Math.round(keyed(tr.coat, t) * 20) / 20, drip: Math.round(keyed(tr.drip, t) * 40) / 40 };
  if (tr.loopAt !== undefined && t >= tr.loopAt) pose.tapeLoop = Math.round(8 * 0.16 * Math.sin(t * 5.2)) / 8; if (tr.socksAt !== undefined && t >= tr.socksAt) pose.socks = "#FFFFFF";
  if (tr.mark) pose.mark = { kind: tr.mark.kind, k: Math.round(keyed(tr.mark.keys, t) * 20) / 20 }; if (tr.headTint) pose.headTint = { col: tr.headTint.col, k: Math.round(keyed(tr.headTint.keys, t) * 20) / 20 };
  const out: ActorState = { pose, pos, floor: tr.floorY ?? base[1] };
  if (inCar) { const a = gripOf(armsPrev), b = gripOf(armsNow), e = k.arms !== undefined ? easeBy(k.ease, u) : 1; out.grip = [lerp(a[0], b[0], e), lerp(a[1], b[1], e)]; }
  if (G) { out.floor = gfloor; out.tilt = tilt || undefined; out.gslope = gslope; }
  if (tr.roll) out.roll = keyed(tr.roll, t); if (out.roll !== undefined && stNow === "plank") { pose.legNear = { ...pose.legNear, pitch: -out.roll }; pose.legFar = { ...pose.legFar, pitch: -out.roll }; } // a falling plank: the soles stay flat on the floor if (tr.hide) out.hide = t >= tr.hide[0] && t < tr.hide[1];
  if (tr.gait) applyGait3(tr, t, o, out);
  if (tr.speech) applySpeech(tr, t, out, armsNow === "relaxed" && !mov && !(tr.prop && tr.prop !== "none"), o.acting);
  if (tr.acts) applyActs(tr, t, o, out);
  return out;
}
