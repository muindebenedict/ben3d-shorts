// Act 1 of "What If You Could Control Your Friction Every Morning?" as Beat[] data. Times passed to s() are ABSOLUTE
// seconds of audio/01_act1.mp3 (word timings: 02-videos/friction-ep1/act1_words.json); s() turns them into beat time.
import type { Beat } from "../../hybrid25d/showcase";
import type { ActorKey, ActorTrack, PathKey } from "../../hybrid25d/performance";
import type { CamKey, V3 } from "../../hybrid25d/runtime";
import { frame, dollyIn, staticCam, trackFollow, withShake, impactShake, handheld, dutch, punchIn, FrameOpts } from "../../hybrid25d/camera";
import { antiTwin, crowdRow, foregroundWipe, CrowdEntry, CrowdPose, STUDENTS } from "../../hybrid25d/characters";
import { GYM, gymStands, HALL, BED, CUT, streetY } from "../../hybrid25d/sets/school/anchors";
import { GYM_L, HALL_L, MORNING, DAWN, LOOM, STREET_L } from "./bands";

export const ACT1_FRAMES = 3976;                 // 132.53 s of voice at 30 fps
const YS = 0.9;                                  // "you" is a teen: 0.9 of the figure height
const S = -12, M = -14, L = -16, XL = -18;       // sfx level under the voice (dB): S = hero hit, XL = bed
type Rel = (abs: number) => number;
type Make = (s: Rel, d: number) => Omit<Beat, "id" | "from" | "dur">;
const DEFS: { id: string; at: number; make: Make }[] = [];
const beat = (id: string, at: number, make: Make) => { DEFS.push({ id, at, make }); };
const run = (t0: number, p0: V3, t1: number, p1: V3): PathKey[] => [{ t: t0, p: p0 }, { t: t1, p: p1 }];
const stay = (p: V3): PathKey[] => [{ t: 0, p }];
const pts = (p: PathKey[]) => p.map((k) => ({ t: k.t, p: k.p }));
const track = (p: PathKey[], o: FrameOpts, dy = 0) => trackFollow(frame([p[0].p[0], p[0].p[1] + dy, p[0].p[2]], { scale: YS, ...o }), pts(p));
const cam = (pos: V3, look: V3, fov = 38): CamKey => ({ pos, look, fov });
const you = (path: PathKey[], keys: ActorKey[], o: Partial<ActorTrack> = {}): ActorTrack => ({ id: "you", mode: "stand", path, keys, pack: {}, ...o });
const NOPACK = { pack: { off: 0 } };
const POSE: Record<"stand" | "scared" | "wave", CrowdPose> = { stand: "stand_watch", scared: "scared", wave: "cheer_hands_up" };
const kids = (n: number, x0: number, dx: number, z: number, pose: "stand" | "scared" | "wave", seed = 1): CrowdEntry[] => crowdRow({ n, x0, dx, z, dz: 0.5, pose: POSE[pose], seed });
const one = (who: string, pose: CrowdPose, x: number, z: number, o: Partial<CrowdEntry> = {}): CrowdEntry => ({ who, pose, path: stay([x, 0, z]), ...o });
const STANDS = { kind: "crowd", list: gymStands(3), q: 0.5, soft: 1.6, haze: 0.12, order: 7 };                         // full bleachers behind every gym shot
// hallway students along the lockers: a little soft, so the action in front stays the sharpest thing on screen
const HALLWAY = { q: 0.8, soft: 2.4, haze: 0.1 };
const LOCKERS_A = (x: number) => ({ kind: "crowd", ...HALLWAY, list: [one("c_locs", "stand_idle", x - 4.6, -1.05, { v: 1 }), one("c_bob", "stand_watch", x - 3.4, -1.1, { v: 0 }), one("c_afro", "stand_watch", x + 1.95, -1.05, { v: 1, flip: true }), one("c_braids", "stand_watch", x + 3.1, -1.1, { v: 2, flip: true }), one("c_capback", "stand_idle", x + 4.4, -1.0, { v: 4, flip: true })] });
const LOCKERS_B = (pose: CrowdPose) => ({ kind: "crowd", ...HALLWAY, list: [one("c_ponytail", pose, 11.3, -1.05, { v: 0 }), one("c_spiky", pose, 12.45, -1.1, { v: 2 }), one("c_blonde", pose, 13.45, -1.05, { v: 1 }), one("c_beanie", pose, 17.6, -1.05, { v: 0, flip: true }), one("c_puffs", pose, 18.6, -1.0, { v: 2, flip: true })] });

// =================================================== cold open: the science fair ===================================================
beat("open_slide", 0, (s, d) => { const p = run(0, [-11.5, 0, 1.6], d, [-5.6, 0, 1.6]); return { set: "gym_a", light: GYM_L,
  cam: withShake(track(p, { size: "mls", yaw: 12, side: 0.18, lens: "wide" }), handheld(0.012, 0.8, 2)),
  actors: [you(p, [{ t: 0, facing: 1, expr: "shock", arms: "flail", stance: "skate" }, { t: s(1.2), expr: "worried", look: [0.4, 0.5] }])],
  items: [{ kind: "crowd", list: kids(9, -12, 1.5, -1.6, "stand") }, { kind: "suds", at: [-8.6, 0, 1.5], w: 9, d: 1.1, n: 16 }], hud: [{ kind: "streaks", n: 12, soft: true }],
  sfx: [{ t: 0, type: "slide_sweep", gain_db: M, dur: 2.2 }] }; });
beat("wide_chase", 2.3, (_s, d) => { const p = run(0, [-7.5, 0, 1.6], d, [1.6, 0, 1.6]); return { set: "gym_a", light: GYM_L,
  cam: { a: cam([-2.6, 2.3, 9.6], [-4.4, 1.5, -1], 46), b: cam([-1.2, 2.1, 9.2], [-0.9, 1.5, -1], 46), ease: "linear" },
  actors: [you(p, [{ t: 0, facing: 1, expr: "worried", arms: "flail", stance: "skate" }])],
  items: [{ kind: "volcano", path: run(0, [-16.5, 0, 1.3], d, [-2.3, 0, 1.3]), wob: 1, foam: 1, splash: 1 }, { kind: "crowd", list: kids(12, -13, 1.75, -1.9, "stand", 3) }],
  sfx: [] }; });
beat("volcano_front", 5.2, (s, d) => { const p = run(0, [-6.2, 0, 1.6], d, [1.9, 0, 1.6]); return { set: "gym_a", light: GYM_L,
  cam: withShake(trackFollow(cam([-3.0, 0.6, 3.9], [-7.0, 1.3, 1.1], 48), pts(p)), handheld(0.02, 1.3, 5)),
  actors: [you(p, [{ t: 0, facing: 1, expr: "shock", arms: "flail", stance: "skate" }, { t: s(7.4), expr: "worried", look: [-0.8, 0] }])],
  items: [{ kind: "volcano", path: run(0, [-9.5, 0, 0.9], d, [-0.25, 0, 0.9]), wob: 1, foam: 1.1, splash: 1 }, { kind: "crowd", list: kids(11, -13, 1.9, -2, "scared", 5) }],
  sfx: [{ t: s(6.1), type: "impact_thud", gain_db: M }] }; });
beat("foam_cu", 9.2, (s, d) => { const p = run(0, [-3, 0, 1.2], d, [0.6, 0, 1.2]); return { set: "gym_a", light: GYM_L,
  cam: withShake(trackFollow(cam([-1.3, 2.75, 4.0], [-2.95, 2.2, 1.2], 36), pts(p)), handheld(0.02, 1.4, 7)),
  items: [{ kind: "volcano", path: p, wob: 1, foam: 1.35, splash: 1.5 }], sfx: [{ t: s(9.6), type: "foam_bubble", gain_db: S, dur: 1.5 }] }; });
beat("scatter", 11.3, (_s, d) => {
  const W = antiTwin(8, 4, STUDENTS), go = (x: number, z: number, x1: number, z1: number, i: number): CrowdEntry => ({ who: W[i], pose: "scatter_react", v: i, path: [{ t: 0.1, p: [x, 0, z] as V3 }, { t: d + 0.1, p: [x1, 0, z1] as V3 }] }), p = run(0, [-2.6, 0, 1.6], d, [1.2, 0, 1.6]);
  return { set: "gym_a", light: GYM_L, cam: { a: cam([1.5, 5.2, 9.2], [-0.8, 0.5, 0.2], 46), b: cam([2.0, 5.0, 8.7], [-0.2, 0.6, 0.2], 46), ease: "linear" },
    actors: [you(p, [{ t: 0, facing: 1, expr: "shock", arms: "flail", stance: "skate" }])],
    items: [{ kind: "volcano", path: run(0, [-6.4, 0, 1.2], d, [-2.2, 0, 1.2]), wob: 1, foam: 1.2, splash: 1 }, { kind: "crowd", list: [go(-1.6, -0.6, -6.4, -2.2, 0), go(-0.6, 0.2, -5, -2.4, 1), go(0.8, -1, 6, -2, 2), go(1.6, 0.4, 7, -0.6, 3), go(2.6, 2.6, 7.6, 3.2, 4), go(-3.8, 3.4, -8, 4, 5), go(0, 3.6, 5, 4.4, 6), go(3.4, -1.6, 8, -2.4, 7)] }],
    sfx: [{ t: 0.1, type: "sneaker_chirp", gain_db: L }] }; });
beat("judges_dive", 12.7, (s) => { const jx = GYM.judges.x, jz = GYM.judges.z - 0.75, dv = s(13.1);
  const J = (id: string, x: number, o: number): ActorTrack => ({ id, mode: "stand", prop: "clipboard", path: [{ t: 0, p: [x, 0, jz] }, { t: dv + o, p: [x, 0, jz], ease: "inout" }, { t: dv + o + 0.24, p: [x, -0.62, jz] }],
    keys: [{ t: 0, facing: x > jx ? -1 : 1, expr: "calm", arms: "clipboard" }, { t: 0.12 + o, expr: "shock" }, { t: dv + o, arms: "shield", tr: 0.16 }] });
  return { set: "gym_a", light: GYM_L, cam: { a: cam([jx - 0.6, 1.5, 2.9], [jx, 0.98, jz], 40), b: cam([jx - 0.5, 1.4, 2.4], [jx, 0.92, jz], 40), ease: "inout" },
    actors: [J("judge_head", jx - 1.1, 0), J("judge_2", jx, 0.12), J("judge_3", jx + 1.1, 0.05)], sfx: [{ t: dv, type: "whoosh_fast", gain_db: M }, { t: dv + 0.3, type: "impact_thud", gain_db: L }] }; });
beat("suds_feet", 14.5, (_s, d) => { const p = run(0, [-3.4, 0, 1.7], d, [2.6, 0, 1.7]); return { set: "gym_a", light: GYM_L, cam: trackFollow(cam([-2.75, 0.34, 3.35], [-3.25, 0.22, 1.7], 34), pts(p)),
  actors: [you(p, [{ t: 0, facing: 1, expr: "shock", arms: "flail", stance: "skate" }])], items: [-3.2, 0.6, 4.4].map((x) => ({ kind: "suds", at: [x, 0, 1.75], w: 4.5, d: 1.5, n: 26 })), hud: [{ kind: "streaks", n: 9, soft: true }],
  sfx: [{ t: 0.2, type: "foam_bubble", gain_db: M, dur: 1.6 }] }; });
beat("grab_table", 17.0, (s) => { const z = 1.78, a = GYM.grab.x - 0.75, b = GYM.grab.x + 0.72;
  const p: PathKey[] = [{ t: 0, p: [a - 2.2, 0, z], ease: "out" }, { t: s(17.75), p: [a, 0, z] }, { t: s(18.6), p: [a + 0.05, 0, z], ease: "in" }, { t: s(19.9), p: [b, 0, z] }, { t: s(20.4), p: [b + 1.9, 0, z] }];
  return { set: "gym_a", light: GYM_L, cam: { a: cam([5.7, 1.35, 6.0], [5.4, 0.95, 1.4], 38), b: cam([6.6, 1.25, 5.2], [6.6, 0.95, 1.4], 38), ease: "inout" },
    actors: [you(p, [{ t: 0, facing: 1, expr: "shock", arms: "reach_table", stance: "skate" }, { t: s(17.75), expr: "worried" }, { t: s(18.7), expr: "shock", look: [0.5, 0.7] }, { t: s(19.95), arms: "flail" }])],
    items: [{ kind: "crowd", list: kids(5, 1.5, 1.3, -2.2, "scared", 9) }], vfx: [{ kind: "dust", t: s(17.78), at: [a, 0, z], size: 0.6, dir: 1 }],
    sfx: [{ t: s(17.6), type: "impact_thud", gain_db: M }, { t: s(18.75), type: "sneaker_chirp", gain_db: M, dur: 0.9 }] }; });
beat("try_again", 20.35, (s, d) => { const p = run(0, [-6, 0, 1.6], d, [-1.4, 0, 1.6]); return { set: "gym_a", light: GYM_L, cam: track(p, { size: "mcu", yaw: 8, side: 0.12 }),
  actors: [you(p, [{ t: 0, facing: 1, expr: "angry", arms: "relaxed", stance: "skate" }, { t: s(20.6), arms: "reach_table", tr: 0.14 }, { t: s(21.15), arms: "flail", expr: "worried" }, { t: s(21.72), arms: "relaxed", expr: "deadpan", look: [0, 0] }])],
  items: [{ kind: "crowd", list: kids(8, -7, 1.6, -2, "scared", 12) }], sfx: [{ t: s(20.65), type: "whoosh_fast", gain_db: M }] }; });
beat("behind_you", 22.2, (s) => { const at: V3 = [-1.9, 0, -1.7], o: FrameOpts = { yaw: -10, scale: 0.93, side: 0.2 }, k0 = frame(at, { ...o, size: "ms" }), k1 = frame(at, { ...o, size: "mcu" });
  return { set: "gym_a", light: GYM_L, cam: { a: k0, keys: [{ t: s(23.95), k: k0, ease: "snap" }, { t: s(24.1), k: k1, ease: "linear" }], b: k1 },
    actors: [{ id: "screamer", mode: "stand", path: stay(at), keys: [{ t: 0, facing: 1, expr: "worried", arms: "relaxed" }, { t: s(23.1), expr: "shock", tilt: -0.05 }, { t: s(23.85), arms: "shout", tr: 0.14 }], talk: [[s(24.02), s(24.9)]] }],
    items: [{ kind: "crowd", list: kids(5, -5.6, 1.9, -2.7, "scared", 16) }], hud: [{ kind: "burst", at: [at[0] + 0.45, 1.25, at[2]], t0: s(24.02), t1: s(24.95), a0: -30, a1: 45, n: 4, s: 0.9 }, { kind: "bubble", t0: s(24.0), t1: s(25.1), x: 0.77, y: 0.2, to: [0.45, 0.4], size: 0.075, text: "Behind you!" }],
    sfx: [] }; });
beat("glance", 25.1, (s, d) => { const p = run(0, [-3.4, 0, 1.6], d, [-1.0, 0, 1.6]); return { set: "gym_a", light: GYM_L, cam: track(p, { size: "mcu", side: -0.16 }),
  actors: [you(p, [{ t: 0, facing: 1, expr: "deadpan", arms: "balance", stance: "skate" }, { t: s(25.42), facing: -1, expr: "calm", look: [0.6, -0.2], tr: 0.16 }, { t: s(26.1), expr: "shock", look: [0.6, -0.9], tilt: -0.14, tr: 0.12 }])],
  items: [{ kind: "volcano", path: run(0, [-6.3, 0, 0.35], d, [-2.2, 0, 0.35]), wob: 1, foam: 1.3, splash: 1 }], sfx: [] }; });
beat("loom", 26.5, (s) => ({ set: "gym_a", light: LOOM, cam: withShake({ a: dutch(cam([0.95, 0.24, 3.1], [0.05, 1.45, 0], 60), -4), b: dutch(cam([0.8, 0.2, 2.65], [0.0, 1.5, 0], 62), -7), ease: "out" }, impactShake(s(26.62), 0.05)),
  actors: [you(stay([1.02, 0, 0.75]), [{ t: 0, facing: -1, expr: "shock", arms: "head_grab", stance: "skate", look: [0.4, -0.9], tilt: -0.16 }])],
  items: [{ kind: "volcano", path: [{ t: 0, p: [-1.7, 0, 0.35], ease: "out" }, { t: 0.7, p: [-0.75, 0, 0.35] }], wob: 0.6, foam: 1.6, splash: 1.8, tip: 0.17 },
    { kind: "crowd", q: 0.8, soft: 1.2, haze: 0.06, list: [one("judge_head", "judge_react", 2.75, -2.75, { flip: true, v: 0 }), one("judge_2", "judge_react", 3.45, -2.9, { flip: true, v: 1 }), one("judge_3", "judge_react", 4.15, -2.75, { flip: true, v: 2 }),   // judges by the display tables, right of you
      { who: "c_beanie", pose: "scatter_react", v: 1, path: run(0, [-1.9, 0, -1.7], 1.05, [-5.1, 0, -1.9]) }, { who: "c_puffs", pose: "scatter_react", v: 2, path: run(0, [-3.0, 0, -1.2], 1.05, [-5.9, 0, -1.4]) }, one("c_spiky", "scared", -5.3, -2.6, { v: 0 })] }], sfx: [{ t: s(26.6), type: "impact_thud", gain_db: S }] }));
beat("rewind", 27.55, (_s, d) => { const F = 4.8, p = run(0, [-9.5, 0, 1.6], F, [8.5, 0, 1.6]); return { set: "gym_a", light: GYM_L, play: { t0: F, rate: -F / d },
  cam: { a: cam([-7.5, 1.9, 8.6], [-9, 1.3, 0], 46), b: cam([6.2, 1.9, 8.6], [7, 1.3, 0], 46), ease: "linear" }, actors: [you(p, [{ t: 0, facing: 1, expr: "shock", arms: "flail", stance: "skate" }])],
  items: [{ kind: "volcano", path: run(0, [-13.4, 0, 1.2], F, [4.8, 0, 1.2]), wob: 1, foam: 1.2, splash: 1 }, { kind: "crowd", list: kids(9, -10, 2.2, -1.8, "scared", 5) }], hud: [{ kind: "rewind", dur: d }], sfx: [{ t: 0, type: "vhs_rewind", gain_db: S, dur: 1.8 }] }; });

// =================================================== 7:00 AM: the dial ===================================================
const FACE: V3 = [BED.sit[0], 0.12, BED.sit[2]];
beat("asleep", 29.4, () => ({ set: "bedroom", light: DAWN, cam: dollyIn(cam([-1.0, 1.75, 3.0], [-1.3, 0.85, -1.2], 38), 0.16),
  actors: [you(stay([-0.42, 0.62, -1.05]), [{ t: 0, facing: 1, expr: "content", arms: "relaxed" }], { ...NOPACK, roll: [{ t: 0, v: 1.5 }] })],
  items: [{ kind: "sprite", art: "blanket", path: stay([-0.95, 0.48, -0.96]), order: 11, noShadow: true, sq: Array.from({ length: 5 }, (_, i) => ({ t: i * 0.9, v: i % 2 ? 1.05 : 1 })) }],
  hud: [{ kind: "zzz", at: [-1.75, 1.15, -1.0] }], fx: [{ kind: "motes", density: 0.6 }], sfx: [], transition: { in: "flash", frames: 8 } }));
beat("alarm", 32.4, (s) => { const [x, y, z] = BED.clock; return { set: "bedroom", light: MORNING,
  cam: withShake(dollyIn(cam([x + 0.28, y + 0.3, z + 1.35], [x + 0.06, y + 0.13, z], 30), 0.14), impactShake(s(32.72), 0.012, 24), impactShake(s(33.0), 0.012, 24)),
  hud: [{ kind: "burst", at: [x, y + 0.14, z + 0.14], t0: s(32.72), t1: s(33.6), n: 7, s: 0.42, a0: 25, a1: 155 }],
  sfx: [32.72, 33.28].map((t) => ({ t: s(t), type: "dial_beep", gain_db: M })) }; });
beat("dial_reveal", 33.9, (s) => ({ set: "bedroom", light: MORNING, cam: { a: cam([-0.3, 1.25, 4.3], [-0.95, 1.45, -1], 44), b: cam([-0.6, 1.15, 3.5], [-0.98, 1.6, -1], 44), ease: "inout" },
  actors: [you(stay(BED.sit), [{ t: 0, facing: 1, view: "front", expr: "calm", arms: "relaxed", stance: "sit_edge", lid: 0.7 }, { t: s(34.5), expr: "shock", look: [0, -1], tilt: -0.14, tr: 0.2 }, { t: s(37.2), expr: "look_up" }], NOPACK)],
  hud: [{ kind: "dial", at: BED.dial, size: 0.55, in: s(34.0), keys: [{ t: 0, v: 100 }, { t: s(36.1), v: 0, tr: 0.35 }, { t: s(36.8), v: 1000, tr: 0.6 }, { t: s(37.8), v: 100, tr: 0.55 }] }],
  sfx: [{ t: s(33.95), type: "whoosh_soft", gain_db: M }, { t: s(36.8), type: "dial_beep", gain_db: L }] }));
const LINES = (s: Rel) => [{ t: s(40.7), s: "SURFACE FRICTION", blink: true }, { t: s(42.05), s: "SKIN + WORN ITEMS ONLY", blink: true }, { t: s(43.9), s: "INTERNAL ORGANS EXCLUDED", blink: true, hot: true }, { t: s(45.55), s: "LOCKS UNTIL TOMORROW", blink: true }];
const dialCU = cam([-1.0, 2.1, 1.35], [-1.0, 2.14, -1.5], 40);
beat("dial_text", 38.65, (s) => ({ set: "bedroom", light: MORNING, cam: dollyIn(dialCU, 0.07), hud: [{ kind: "dial", at: BED.dial, size: 0.52, keys: [{ t: 0, v: 100 }], lines: LINES(s), lineK: 0.21 }],
  sfx: [{ t: s(40.7), type: "dial_beep", gain_db: L }, ] }));
beat("belly", 44.45, () => ({ set: "bedroom", light: MORNING, cam: staticCam(frame(FACE, { size: "ms", scale: YS, yaw: 6, side: 0.02 })),
  actors: [you(stay(BED.sit), [{ t: 0, facing: 1, view: "front", expr: "worried", arms: "relaxed", stance: "sit_edge", look: [0, -0.8] }, { t: 0.25, arms: "belly", look: [0, 0.9], tilt: 0.1, tr: 0.16 }], NOPACK)], sfx: [] }));
beat("lock_line", 45.5, (s) => ({ set: "bedroom", light: MORNING, cam: dollyIn(dialCU, 0.05), hud: [{ kind: "dial", at: BED.dial, size: 0.52, keys: [{ t: 0, v: 100 }], lines: LINES(s), lineK: 0.21 }], sfx: [{ t: s(45.55), type: "dial_beep", gain_db: M }] }));
beat("blink", 47.2, (s) => ({ set: "bedroom", light: MORNING, cam: staticCam(frame(FACE, { size: "mcu", scale: YS, yaw: 8, side: 0.2 })),
  actors: [you(stay(BED.sit), [{ t: 0, facing: 1, expr: "calm", arms: "relaxed", stance: "sit_edge", look: [0.5, -0.6] }, { t: s(47.45), expr: "content", tr: 0.05 }, { t: s(48.05), expr: "shock", look: [0.6, -0.6], tr: 0.05 }, { t: s(48.7), expr: "deadpan" }], NOPACK)],
  hud: [{ kind: "dial", x: 0.72, y: 0.34, size: 0.2, keys: [{ t: 0, v: 100 }] }], sfx: [] }));

// ---- four frame-in-frame cutaways: 0, 100, 300, 1000 % ----
beat("cut_0", 49.6, (s) => { const h = 0.58, k0 = cam([-0.4, 1.55, 4.6], [-0.65, 1.02, -0.9], 40); return { set: "bedroom", light: MORNING,
  cam: { a: k0, keys: [{ t: s(51.35), k: k0, ease: "out" }], b: cam([0.9, 1.4, 4.6], [0.95, 0.92, -0.6], 40) },
  actors: [you([{ t: 0, p: [-1.5, h, -0.8] }, { t: s(51.4), p: [-1.5, h, -0.8], ease: "out" }, { t: s(52.15), p: [0.0, h, -0.5], ease: "in" }, { t: s(52.42), p: [0.6, 0, -0.4], ease: "out" }, { t: s(53.2), p: [1.75, 0, -0.1] }],
    [{ t: 0, facing: 1, expr: "calm", arms: "relaxed", stance: "sit_floor" }, { t: s(50.3), expr: "surprised_shy", tilt: -0.18, arms: "head_grab", tr: 0.3 }, { t: s(50.74), expr: "content", tilt: 0.3, arms: "belly", tr: 0.07 }, { t: s(51.4), expr: "shock", arms: "flail", tilt: -0.1 }], NOPACK)],
  hud: [{ kind: "burst", at: [-1.05, h + 0.75, -1.0], t0: s(50.74), a0: -50, a1: 20, n: 4, s: 0.9, col: "#FFFFFF" }, { kind: "card", v: 0, bg: "#4DB3DE" }], vfx: [{ kind: "dust", t: s(52.45), at: [0.6, 0, -0.4], size: 0.8, dir: 1 }],
  sfx: [{ t: 0, type: "whoosh_fast", gain_db: M }, { t: s(51.4), type: "slide_sweep", gain_db: M, dur: 0.9 }, { t: s(52.45), type: "impact_thud", gain_db: M }] }; });
beat("cut_100", 53.3, (s) => ({ set: "bedroom", light: MORNING, cam: staticCam(cam([1.35, 1.2, 4.0], [1.35, 0.92, 0.1], 38)),
  actors: [you(stay([1.35, 0, 0.1]), [{ t: 0, view: "front", facing: 1, expr: "deadpan", arms: "relaxed", look: [0, 0] }, { t: s(54.95), look: [0.6, 0], tr: 0.3 }], { blinks: [s(54.5), s(55.3)] })],
  hud: [{ kind: "card", v: 100, bg: "#58BFA8" }], sfx: [] }));
beat("cut_300", 55.7, (s, d) => { const c0 = s(57.6), z = 0.2, st: PathKey[] = [{ t: 0, p: [0, 0, z] }, { t: c0, p: [0, 0, z], ease: "out" }, { t: s(57.95), p: [0, 0.28, z] }];
  const ks: ActorKey[] = [{ t: 0, view: "front", facing: 1, expr: "calm", arms: "relaxed", stance: "stand" }, { t: c0, arms: "brace_walls", stance: "wedge", expr: "surprised_shy", tr: 0.16 }, { t: s(58.4), expr: "smirk" }];
  let y = 0.28; for (let i = 0, t = s(58.75); t < d - 0.1; i++, t += 0.3) { st.push({ t, p: [0, y, z], ease: "out" }); y += 0.36; st.push({ t: t + 0.2, p: [0, y, z] }); ks.push({ t, stance: i % 2 ? "wedge" : "wedge2", tr: 0.16, ...(i === 2 ? { expr: "proud" } : {}) }); }
  return { set: "cutaway", light: GYM_L, cam: { a: cam([0.15, 1.1, 4.3], [0, 0.95, 0], 40), keys: [{ t: s(58.7), k: cam([0.15, 1.15, 4.3], [0, 1.0, 0], 40), ease: "inout" }], b: cam([0.2, 2.7, 4.3], [0, 3.4, 0], 40) }, actors: [you(st, ks, { ...NOPACK, floorY: 0 })], hud: [{ kind: "card", v: 300, bg: "#F0B73A" }],
    sfx: [{ t: c0 + 0.1, type: "impact_thud", gain_db: M }, { t: s(58.78), type: "sneaker_chirp", gain_db: L }] }; });
beat("cut_1000", 60.5, (s) => { const X = CUT.tile - 0.75; return { set: "cutaway", light: GYM_L,
  cam: withShake({ a: cam([X + 0.55, 1.2, 4.2], [X + 0.5, 0.95, 0.2], 40), keys: [{ t: s(65.6), k: cam([X + 0.6, 1.1, 3.9], [X + 0.55, 0.9, 0.2], 40), ease: "inout" }], b: cam([X + 0.72, 0.95, 3.6], [X + 0.7, 0.68, 0.2], 40) }, impactShake(s(66.62), 0.05)),
  actors: [you([{ t: 0, p: [X, 0, 0.3] }, { t: s(63.0), p: [X, 0, 0.3], ease: "inout" }, { t: s(63.55), p: [X + 0.3, 0, 0.3] }],
    [{ t: 0, facing: 1, expr: "calm", arms: "hips", stance: "stand" }, { t: s(61.9), expr: "proud" }, { t: s(63.0), stance: "step", arms: "relaxed", tr: 0.4 }, { t: s(64.08), expr: "shock", look: [0.2, 1], stance: "lock", tr: 0.08 }, { t: s(65.1), stance: "strain", arms: "balance", tr: 0.25 }, { t: s(65.6), arms: "flail", look: [0.6, 0.4] }, { t: s(65.92), stance: "faceplant", arms: "splat", tilt: -0.34, ease: "in", tr: 0.68 }],
    NOPACK)],
  hud: [{ kind: "burst", at: [X + 0.3, 0.06, 0.4], t0: s(64.12), a0: 15, a1: 165, n: 6, s: 0.85, col: "#FF8A6B" }, { kind: "burst", at: [X + 1.0, 0.16, 0.4], t0: s(66.62), a0: 0, a1: 180, n: 7, s: 1.1, r: 0.4 }, { kind: "card", v: 1000, bg: "#E8604C" }],
  sfx: [{ t: s(64.1), type: "sneaker_chirp", gain_db: M }, { t: s(66.62), type: "impact_thud", gain_db: S }] }; });

// ---- choosing 10 % ----
const PICK: V3 = [1.3, 0, 0.25];
beat("weigh", 67.3, (s) => ({ set: "bedroom", light: MORNING, cam: dollyIn(frame(PICK, { size: "mls", scale: YS, yaw: -8, side: 0.42 }), 0.08),
  actors: [you(stay(PICK), [{ t: 0, facing: 1, expr: "skeptical", arms: "hips", look: [0.8, -0.4] }, { t: s(67.95), expr: "worried", tilt: -0.05 }, { t: s(69.1), expr: "skeptical", tilt: 0 }, { t: s(69.95), expr: "worried", arms: "head_grab" }, { t: s(71.1), arms: "relaxed", expr: "surprised_shy", tilt: 0.07 }, { t: s(71.7), expr: "smirk" }])],
  hud: [{ kind: "dial", x: 0.7, y: 0.45, size: 0.3, keys: [{ t: 0, v: 100 }, { t: s(67.36), v: 0, tr: 0.3 }, { t: s(69.05), v: 1000, tr: 0.4 }, { t: s(70.95), v: 10, tr: 0.45 }] }], sfx: [{ t: s(71.1), type: "dial_beep", gain_db: M }] }));
beat("plan", 72.3, (s) => ({ set: "bedroom", light: MORNING, cam: dollyIn(frame(PICK, { size: "ms", scale: YS, yaw: 6, side: 0.3 }), 0.1),
  actors: [you(stay(PICK), [{ t: 0, facing: 1, expr: "amused", arms: "relaxed", look: [0.7, -0.3] }, { t: s(73.2), arms: "point", expr: "excited" }, { t: s(74.4), arms: "hips", expr: "proud", look: [0, 0.3] }])], hud: [{ kind: "dial", x: 0.74, y: 0.42, size: 0.25, keys: [{ t: 0, v: 10 }] }], sfx: [] }));
beat("smirk", 75.9, (s) => ({ set: "bedroom", light: MORNING, cam: dollyIn(frame(PICK, { size: "cu", scale: YS, yaw: 4 }), 0.12),
  actors: [you(stay(PICK), [{ t: 0, facing: 1, expr: "calm", arms: "relaxed", look: [0.2, 0] }, { t: s(76.3), expr: "smirk", tilt: 0.07, look: [0, 0], tr: 0.25 }], { talk: [[s(77.12), s(77.5)]], blinks: [s(76.9)] })], sfx: [] }));
beat("locked", 77.95, (s) => ({ set: "bedroom", light: MORNING, cam: withShake(punchIn(cam([-1.0, 2.42, 1.35], [-1.0, 2.52, -1.5], 42), s(78.06), 0.14), impactShake(s(78.1), 0.03)),
  hud: [{ kind: "dial", at: BED.dial, size: 0.66, keys: [{ t: 0, v: 10 }], lock: s(78.06) }, { kind: "burst", at: BED.dial, t0: s(78.08), n: 12, s: 3.0, col: "#7CFF9B" }], sfx: [{ t: s(78.06), type: "dial_lock", gain_db: S }] }));
beat("brace", 78.8, (s) => { const a: V3 = [0.36, 0, -0.66]; return { set: "bedroom", light: MORNING, cam: { a: cam([0.55, 0.62, 2.3], [0.25, 0.55, -0.7], 40), keys: [{ t: s(80.6), k: cam([0.35, 0.95, 2.7], [0.35, 0.75, -0.7], 40), ease: "inout" }], b: cam([0.45, 0.95, 2.7], [0.5, 0.75, -0.7], 40) },
  actors: [you([{ t: 0, p: a }, { t: s(81.2), p: a, ease: "in" }, { t: s(81.72), p: [1.0, 0, -0.6] }], [{ t: 0, facing: 1, expr: "smirk", arms: "relaxed", stance: "stand" }, { t: s(79.4), stance: "brace", arms: "hips", tr: 0.25 }, { t: s(80.8), expr: "excited", look: [0.5, 0] }, { t: s(81.18), stance: "surf", arms: "balance", tr: 0.14 }])],
  sfx: [{ t: s(81.2), type: "whoosh_soft", gain_db: M }] }; });
beat("shoot_door", 81.7, (s, d) => ({ set: "bedroom", light: MORNING, cam: { a: cam([8.3, 1.25, 1.75], [3.2, 0.95, -0.02], 34), keys: [{ t: s(83.7), k: cam([8.3, 1.2, 1.85], [3.3, 0.9, 0], 34), ease: "inout" }, { t: s(84.55), k: cam([8.2, 1.15, 3.4], [6.3, 0.85, 0.2], 42), ease: "linear" }], b: cam([9.0, 1.15, 4.0], [9.4, 0.85, 0.3], 42), ease: "linear" },
  actors: [you([{ t: 0, p: [0.6, 0, -0.55] }, { t: s(84.1), p: [3.7, 0, 0.12] }, { t: d, p: [8.6, 0, 0.3] }], [{ t: 0, facing: 1, expr: "excited", arms: "balance", stance: "surf" }, { t: s(83.4), expr: "happy" }, { t: s(84.7), expr: "surprised_shy", arms: "flail", stance: "skate" }])],
  hud: [{ kind: "streaks", n: 8, soft: true }], sfx: [{ t: 0.05, type: "slide_sweep", gain_db: M, dur: 2.2 }, { t: s(84.05), type: "whoosh_fast", gain_db: M }] }));

// =================================================== downhill ===================================================
const st = (x: number, z = 0.9, dy = 0): V3 => [x, streetY(x) + dy, z], HILL = [{ t: 0, v: -0.148 }];
beat("street_wide", 85.5, (s, d) => ({ set: "school_street", light: STREET_L, cam: { a: cam([-14.2, streetY(-14.2) + 2.2, 6.6], [-9, streetY(-9) + 1.1, -0.5], 50), b: cam([-11.6, streetY(-11.6) + 2.3, 6.4], [-3.5, streetY(-3.5) + 0.7, -1], 50), ease: "inout" },
  actors: [you(run(0, st(-13), d, st(-6.4)), [{ t: 0, facing: 1, expr: "excited", arms: "balance", stance: "surf" }, { t: s(86.9), expr: "surprised_shy", look: [0.6, 0.6] }], { roll: HILL })],
  sfx: [], transition: { in: "flash", frames: 6 } }));
beat("luge", 88.1, (s, d) => { const p = run(0, st(-8), d, st(9)); return { set: "school_street", light: STREET_L, cam: withShake(track(p, { size: "mls", yaw: 24, angle: "low", lens: "wide", side: 0.22 }, -0.24), handheld(0.02, 1.4, 3)),
  actors: [you(p, [{ t: 0, facing: 1, expr: "surprised_shy", arms: "balance", stance: "surf" }, { t: s(89.6), expr: "excited" }], { roll: HILL })], hud: [{ kind: "streaks", n: 18, deg: 8, road: 9, trail: "you" }],
  sfx: [{ t: 0, type: "slide_sweep", gain_db: M, dur: 2.5 }] }; });
beat("street_blur", 90.8, (s, d) => { const x0 = -6, v = 5.4, X = (t: number) => x0 + v * t, p = run(0, st(x0, 1.5), d, st(X(d), 1.5)), g = s(92.15), o = s(93.15), m = s(94.6), gx = X(g) + 0.3; // pass times: each gag is ahead of you, in clear view, while it is named
  return { set: "school_street", light: STREET_L, cam: withShake(track(p, { size: "ls", yaw: 6, lens: "wide", side: 0.86, scale: 1.12 }, 0.12), handheld(0.016, 1.2, 9)),
    actors: [you(p, [{ t: 0, facing: 1, expr: "excited", arms: "balance", stance: "surf" }, { t: g, expr: "surprised_shy" }, { t: s(92.6), expr: "excited" }, { t: o + 0.1, expr: "shock" }, { t: s(93.5), expr: "happy" }], { roll: HILL }),
      { id: "street_neighbor", mode: "stand", prop: "groceries", propOff: g, path: stay(st(gx + 0.42, -0.2)), keys: [{ t: 0, facing: -1, expr: "calm", arms: "hug_bag" }, { t: g, expr: "shock", arms: "flail", tr: 0.12 }] },
      { id: "scooter_rider", mode: "stand", prop: "coffee_cup", roll: HILL, path: stay(st(X(m) + 0.52, -0.1, 0.27)), keys: [{ t: 0, facing: -1, expr: "calm", arms: "sip", stance: "sit_edge", look: [0, 0] }, { t: m, expr: "shock", look: [0.8, 0] }] }],
    items: [{ kind: "sprite", art: "groceries", t0: g, flip: true, path: [{ t: g, p: st(gx + 0.08, -0.1, 0.74), ease: "out" }, { t: g + 0.3, p: st(gx + 0.4, 0, 1.75), ease: "in" }, { t: g + 0.7, p: st(gx + 1.3, 0.1, 0) }], floor: streetY(gx), roll: [{ t: g, v: 0 }, { t: g + 0.7, v: -2.4 }] },
      { kind: "sprite", art: "dog", path: stay(st(X(o) + 0.5, 0.0)), fps: 7, flip: true, roll: HILL }, { kind: "moped", path: stay(st(X(m) + 0.1, -0.34)), yaw: Math.PI }],
    hud: [{ kind: "streaks", n: 14, deg: 8.5, road: 14, trail: "you" }], sfx: [{ t: g, type: "whoosh_fast", gain_db: S }, { t: m, type: "whoosh_fast", gain_db: M }] }; });

// =================================================== school hallway ===================================================
const [mx, , mz] = HALL.mat, HEN: V3 = [mx + 0.28, 0, -0.45]; // clear of the slider's hair when the hand goes up
beat("mat_guard", 95.4, (s) => ({ set: "hallway", light: HALL_L, cam: { a: cam([mx + 1.2, 2.9, 5.6], [mx, 0.35, 0.3], 40), keys: [{ t: s(96.2), k: cam([mx + 1.1, 2.7, 5.3], [mx, 0.4, 0.3], 40), ease: "inout" }], b: cam([mx + 0.5, 1.75, 4.6], [mx, 0.78, 0.1], 40) },
  actors: [{ id: "henderson", mode: "stand", path: stay(HEN), keys: [{ t: 0, view: "front", facing: 1, expr: "deadpan", arms: "hips", look: [0, 0] }, { t: s(97.0), look: [-0.8, 0], tr: 0.3 }, { t: s(97.9), look: [0.8, 0], tr: 0.3 }, { t: s(98.6), facing: -1, view: "three_quarter", expr: "skeptical" }] }],
  items: [LOCKERS_A(mx)], sfx: [], transition: { in: "flash", frames: 6 } }));
beat("hen_line", 99.1, (s) => ({ set: "hallway", light: HALL_L, cam: punchIn(frame(HEN, { size: "ms", yaw: -14, side: -0.16 }), s(99.2), 0.12),
  actors: [{ id: "henderson", mode: "stand", path: stay(HEN), keys: [{ t: 0, facing: -1, expr: "skeptical", arms: "hips" }, { t: s(99.15), arms: "halt", expr: "angry", tr: 0.14 }], talk: [[s(99.22), s(100.75)]] }], items: [LOCKERS_A(mx)],
  hud: [{ kind: "bubble", t0: s(99.2), t1: s(100.95), x: 0.21, y: 0.2, to: [0.52, 0.34], text: "Hey, walk,\ndon't run!" }], sfx: [] }));
beat("sir", 100.95, (s, d) => ({ set: "hallway", light: HALL_L, cam: { a: cam([mx - 1.5, 1.1, 4.4], [mx - 1.9, 0.92, 0.6], 40), b: cam([mx + 0.6, 1.1, 4.1], [mx + 0.45, 0.92, 0.6], 40), ease: "linear" },
  actors: [{ id: "henderson", mode: "stand", path: stay(HEN), keys: [{ t: 0, facing: -1, expr: "angry", arms: "halt" }, { t: s(101.9), view: "front", expr: "deadpan", arms: "hips", look: [0.2, 0.3] }, { t: s(102.3), view: "three_quarter", facing: 1, expr: "skeptical", look: [0.6, 0] }] },
    you(run(0, [mx - 3.0, 0.045, mz + 0.15], d, [mx + 0.9, 0.045, mz + 0.15]), [{ t: 0, facing: 1, expr: "smirk", arms: "hips", stance: "surf" }, { t: s(101.05), arms: "talk_open", look: [0, 0] }, { t: s(102.4), arms: "hips", expr: "proud" }], { talk: [[s(101.08), s(102.4)]] })],
  items: [LOCKERS_A(mx), { kind: "crowd", ...HALLWAY, list: [{ who: "c_hood", pose: "walk_pass", v: 0, path: run(0, [mx - 0.9, 0, -0.95], d, [mx - 3.0, 0, -0.95]) }] }],
  hud: [{ kind: "bubble", t0: s(101.05), t1: s(102.65), x: 0.2, y: 0.2, to: [0.42, 0.42], text: "Feet haven't left\nthe ground, sir." }], sfx: [] }));
beat("corner", 102.7, (_s, d) => { const c = HALL.corner; return { set: "hallway", light: HALL_L, cam: withShake({ a: dutch(cam([c + 3.0, 1.9, 5.2], [c, 0.8, -3.5], 46), 3), b: dutch(cam([c + 2.6, 1.4, 5.0], [c + 1.5, 0.8, -0.2], 46), -6), ease: "inout" }, handheld(0.012, 1, 4)),
  actors: [you([{ t: 0, p: [c + 0.4, 0, -7.6] }, { t: d * 0.5, p: [c - 0.1, 0, -2.4] }, { t: d * 0.72, p: [c + 0.5, 0, -0.4] }, { t: d, p: [c + 2.7, 0, 0.6] }], [{ t: 0, view: "front", facing: 1, expr: "excited", arms: "balance", stance: "surf" }, { t: d * 0.52, view: "three_quarter", stance: "skate", arms: "flail", expr: "surprised_shy", tr: 0.2 }], { roll: [{ t: 0.3, v: 0 }, { t: d * 0.62, v: 0.3 }, { t: d, v: 0.1 }] })],
  vfx: [{ kind: "dust", t: d * 0.62, at: [c + 0.1, 0, -1.0], size: 0.7, dir: -1 }], sfx: [{ t: d * 0.42, type: "sneaker_chirp", gain_db: M, dur: 0.6 }] }; });
beat("strap", 104.3, (s, d) => { const p = run(0, [8.2, 0, 0.6], d, [10.2, 0, 0.6]); return { set: "hallway", light: HALL_L, cam: track(p, { size: "ms", yaw: -4, side: -0.12 }, -0.06),
  actors: [you(p, [{ t: 0, facing: 1, expr: "happy", arms: "balance", stance: "surf" }, { t: s(104.68), expr: "shock", look: [-0.9, 0.6], tr: 0.12 }], { pack: { slip: s(104.6) } })], hud: [{ kind: "burst", at: [9.15, 1.0, 0.65], t0: s(104.6), a0: 80, a1: 200, n: 4, s: 0.7 }], sfx: [] }; });
const PX = 12.1, PZ = 0.72; // where the pack screeches dead
beat("pack_drop", 105.3, (s) => { const tD = s(106.3), tL = s(106.55), tS = s(108.15); return { set: "hallway", light: HALL_L, cam: withShake({ a: cam([9.9, 1.15, 5.4], [10.1, 0.75, 0.4], 38), b: cam([12.3, 0.8, 4.6], [12.5, 0.6, 0.4], 38), ease: "linear" }, impactShake(tL, 0.04)),
  actors: [you([{ t: 0, p: [9.4, 0, 0.6] }, { t: tD, p: [11.0, 0, 0.6], ease: "out" }, { t: s(108.4), p: [13.1, 0, 0.6] }], [{ t: 0, facing: 1, expr: "worried", arms: "balance", stance: "surf", look: [-0.8, 0.4] }, { t: tD, expr: "shock", arms: "flail", look: [-0.8, 0.8] }, { t: s(107.4), arms: "tow", tr: 0.2 }], { pack: { slip: -1, off: tD } })],
  items: [{ kind: "sprite", art: "pack", t0: tD, path: [{ t: tD, p: [10.62, 0.55, PZ], ease: "in" }, { t: tL, p: [10.95, 0, PZ], ease: "out" }, { t: tS, p: [PX, 0, PZ] }], floor: 0, roll: [{ t: tD, v: 0 }, { t: tL, v: 0.32 }, { t: tS, v: 0.12 }], order: 9 }, { kind: "skid", from: 10.95, dx: 0.12, w: 0.36, path: [{ t: tL, p: [10.95, 0, PZ], ease: "out" }, { t: tS, p: [PX, 0, PZ] }] }, LOCKERS_B("stand_watch")],
  hud: [{ kind: "tether", actor: "you", to: [PX - 0.05, 0.56, PZ], t0: s(108.2), t1: 99, sag: 0.1 }, { kind: "sparks", path: [{ t: tL, p: [11.2, 0.03, PZ + 0.04], ease: "out" }, { t: tS, p: [PX + 0.2, 0.03, PZ + 0.04] }], t0: tL + 0.1, t1: tS, n: 10 }], vfx: [{ kind: "dust", t: tL, at: [10.95, 0, PZ], size: 0.9, dir: 1 }, { kind: "dust", t: s(107.6), at: [11.9, 0, PZ], size: 0.6, dir: 1 }],
  sfx: [{ t: tL, type: "impact_thud", gain_db: S }, { t: s(107.0), type: "backpack_screech", gain_db: S, dur: 1.2 }] }; });
beat("yank", 108.95, (s) => { const pop = s(110.6); return { set: "hallway", light: HALL_L,
  cam: withShake({ a: cam([12.7, 0.95, 3.9], [12.75, 0.7, 0.4], 38), keys: [{ t: pop, k: cam([12.75, 0.92, 3.4], [12.85, 0.72, 0.4], 38), ease: "out" }], b: cam([13.1, 0.95, 4.3], [13.2, 0.7, 0.4], 38) }, impactShake(s(109.08), 0.035), impactShake(pop, 0.03)),
  actors: [you([{ t: 0, p: [13.1, 0, 0.6], ease: "out" }, { t: s(109.12), p: [13.24, 0, 0.6] }, { t: pop, p: [13.3, 0, 0.6], ease: "in" }, { t: s(111.5), p: [16.6, 0, 0.6] }], [{ t: 0, facing: 1, expr: "surprised_shy", arms: "tow", stance: "surf" }, { t: s(109.06), expr: "shock", stance: "tug", tr: 0.1 }, { t: s(109.7), expr: "angry", look: [-0.7, 0.2] }, { t: pop, arms: "flail", stance: "skate", expr: "shock", tr: 0.1 }], NOPACK)],
  items: [{ kind: "sprite", art: "pack", path: [{ t: 0, p: [PX, 0, PZ] }, { t: pop, p: [PX, 0, PZ], ease: "out" }, { t: pop + 0.2, p: [PX - 0.18, 0, PZ] }], roll: [{ t: 0, v: 0.05 }, { t: s(109.1), v: -0.12 }, { t: pop, v: -0.14 }, { t: pop + 0.25, v: 0.04 }], order: 9 }, { kind: "skid", from: 10.95, dx: 0.12, w: 0.36, path: stay([PX, 0, PZ]) }, LOCKERS_B("stand_watch")],
  hud: [{ kind: "tether", actor: "you", to: [PX + 0.09, 0.56, PZ], t0: 0, t1: pop, sag: 0.05 }, { kind: "sparks", at: [PX + 0.2, 0.03, PZ + 0.04], t0: s(109.0), t1: pop, n: 8 }, { kind: "burst", at: [12.62, 0.78, 0.6], t0: pop, n: 8, s: 0.8 }],
  sfx: [{ t: s(109.06), type: "impact_thud", gain_db: M }, { t: pop, type: "whoosh_fast", gain_db: M }] }; });
const TW: V3 = [HALL.tower, 0, 0.55], PILE = { kind: "book_tower", at: TW, hit: -5, dir: 1, late: -4 };
beat("book_slam", 112.1, (s) => { const hit = s(113.5), slide: PathKey[] = [{ t: 0, p: [11.0, 0, 0.75] }, { t: hit, p: [TW[0] - 0.5, 0, 0.75], ease: "out" }, { t: hit + 0.4, p: [TW[0] + 0.15, 0, 0.35] }]; return { set: "hallway", light: HALL_L, cam: withShake({ a: cam([14.6, 1.15, 5.6], [14.6, 0.85, 0.4], 40), b: cam([15.4, 1.0, 5.0], [15.5, 0.72, 0.4], 40), ease: "out" }, impactShake(hit, 0.08, 14)),
  actors: [you(slide, [{ t: 0, facing: 1, expr: "shock", arms: "flail", stance: "skate" }, { t: s(112.9), arms: "shield", expr: "shock" }, { t: hit, stance: "sit_floor", arms: "flail", tr: 0.3 }, { t: hit + 0.45, expr: "content", arms: "relaxed" }], NOPACK)],
  items: [{ kind: "book_tower", at: TW, hit, dir: 1, late: hit + 9, win: { path: slide.map((k) => ({ ...k, p: [k.p[0] + 0.14, 0.62, k.p[2]] as V3 })), rx: 0.68, ry: 0.78, t1: 0.42 } }, LOCKERS_B("scared")], hud: [{ kind: "burst", at: [TW[0] - 0.05, 0.75, 0.6], t0: hit, n: 11, s: 1.7, r: 0.74 }], vfx: [{ kind: "dust", t: hit + 0.25, at: [TW[0] + 0.6, 0, 1.0], size: 1.4, dir: 1 }, { kind: "dust", t: hit + 0.32, at: [TW[0] - 0.7, 0, 1.0], size: 1.1, dir: -1 }],
  sfx: [{ t: hit, type: "impact_thud", gain_db: S }, { t: hit + 0.03, type: "book_crash", gain_db: S, dur: 1.4 }] }; });
beat("silence", 115.4, (s) => ({ set: "hallway", light: HALL_L, cam: dollyIn(cam([15.9, 1.5, 6.4], [15.9, 0.9, 0], 40), 0.05), items: [{ ...PILE, late: s(116.85) }, LOCKERS_B("stand_watch")],
  vfx: [{ kind: "dust", t: s(117.25), at: [16.75, 0, 1.3], size: 0.35, dir: 1, power: 0.5 }], sfx: [{ t: s(117.24), type: "impact_thud", gain_db: XL }] }));
beat("hen_stroll", 118.15, (s) => ({ set: "hallway", light: HALL_L, cam: { a: cam([13.9, 1.25, 5.3], [13.6, 0.95, 0.3], 40), b: cam([14.7, 1.15, 4.9], [14.6, 0.9, 0.3], 40), ease: "inout" },
  actors: [{ id: "henderson", mode: "walk", prop: "brick_bag", path: run(0, [11.2, 0, 0.7], s(121.0), [13.95, 0, 0.7]), keys: [{ t: 0, facing: 1, expr: "deadpan", arms: "dangle" }, { t: s(121.1), look: [0.4, 0.8], tilt: 0.08, expr: "skeptical" }] }],
  items: [PILE, LOCKERS_B("stand_watch"), { kind: "crowd", q: 0.5, order: 30, list: [foregroundWipe({ pos: [13.9, 1.25, 5.3], look: [13.6, 0.95, 0.3] }, { who: "c_capback", t0: -0.15, t1: 0.7, dir: 1 })] }], sfx: [] }));
beat("hen_period", 121.9, (s) => ({ set: "hallway", light: HALL_L, cam: dollyIn(frame([13.95, 0, 0.7], { size: "mcu", yaw: 10, side: 0.1 }), 0.05),
  actors: [{ id: "henderson", mode: "stand", prop: "brick_bag", path: stay([13.95, 0, 0.7]), keys: [{ t: 0, facing: 1, expr: "deadpan", arms: "dangle", look: [0.4, 0.8], tilt: 0.08 }], talk: [[s(121.96), s(123.3)]] }],
  hud: [{ kind: "bubble", t0: s(121.95), t1: s(123.85), x: 0.785, y: 0.2, size: 0.05, to: [0.5, 0.36], text: "First period hasn't\neven started." }], sfx: [] }));
beat("watch", 123.9, (s) => { const h = 16.0, k0 = cam([h, 0.95, 4.2], [h, 0.6, 0.4], 38); return { set: "hallway", light: HALL_L, cam: { a: k0, keys: [{ t: s(124.9), k: k0, ease: "inout" }, { t: s(126.2), k: cam([h, 1.0, 2.55], [h, 0.94, 1.0], 32), ease: "linear" }], b: cam([h, 1.0, 2.45], [h, 0.95, 1.0], 32) },
  items: [PILE, { kind: "sprite", art: "arm_watch", noShadow: true, order: 9, k: 0.86, path: [{ t: 0, p: [h, -0.62, 0.62] }, { t: s(124.22), p: [h, -0.62, 0.62], ease: "out" }, { t: s(124.5), p: [h, 0.48, 0.62] }], roll: [{ t: s(124.5), v: 0.1 }, { t: s(124.75), v: -0.08 }, { t: s(125.0), v: 0.05 }, { t: s(125.3), v: 0 }] }],
  hud: [{ kind: "burst", at: [h, 1.12, 0.62], t0: s(126.42), a0: 20, a1: 160, n: 5, s: 0.8 }], sfx: [{ t: s(126.4), type: "dial_beep", gain_db: L }] }; });
const YB: V3 = [15.55, 0.3, 0.72], SAM: V3 = [16.75, 0, 0.95];
const youPile = (keys: ActorKey[], o: Partial<ActorTrack> = {}) => you(stay(YB), keys, { ...NOPACK, ...o });
beat("sam_in", 127.6, (s) => ({ set: "hallway", light: HALL_L, cam: dollyIn(cam([16.1, 1.2, 4.6], [16.1, 0.88, 0.6], 38), 0.06),
  actors: [youPile([{ t: 0, facing: 1, expr: "deadpan", arms: "relaxed", stance: "sit_floor", look: [0.3, 0] }, { t: s(128.2), look: [0.8, -0.5], tr: 0.2 }]),
    { id: "sam", mode: "stand", prop: "duct_tape", path: [{ t: 0, p: [18.9, 0, 0.95], ease: "out" }, { t: s(128.35), p: SAM }], keys: [{ t: 0, facing: -1, expr: "calm", arms: "relaxed", stance: "stand" }, { t: s(127.95), stance: "lean_in", tr: 0.3, expr: "skeptical" }, { t: s(128.5), arms: "offer", tr: 0.22, look: [0.2, 0.5] }] }],
  items: [PILE, LOCKERS_B("stand_watch")], sfx: [] }));
beat("sam_line", 130.0, (s) => ({ set: "hallway", light: HALL_L, dof: { amount: 0.55 }, cam: staticCam(frame([SAM[0] - 0.12, 0, SAM[2]], { size: "mcu", scale: 0.86, yaw: -10, side: -0.14 })),
  actors: [{ id: "sam", mode: "stand", prop: "duct_tape", path: stay(SAM), keys: [{ t: 0, facing: -1, expr: "skeptical", arms: "offer", stance: "lean_in", look: [0.2, 0.5] }], talk: [[s(130.14), s(131.2)]] }], items: [PILE, { kind: "crowd", q: 0.5, soft: 6, haze: 0.35, list: [one("c_beanie", "stand_idle", 18.55, -1.05, { v: 0, flip: true })] }], // one faint student, Sam is the focus
  hud: [{ kind: "bubble", t0: s(130.1), t1: s(131.5), x: 0.19, y: 0.24, to: [0.46, 0.46], text: "Have you thought\nthis through?" }], sfx: [] }));
beat("obviously", 131.55, (s) => ({ set: "hallway", light: HALL_L, cam: dollyIn(frame([YB[0], -0.12, YB[2]], { size: "mcu", scale: YS, yaw: 6 }), 0.06),
  actors: [youPile([{ t: 0, facing: 1, expr: "deadpan", arms: "relaxed", stance: "sit_floor", look: [0.5, -0.4] }, { t: s(131.62), expr: "smirk", look: [0, 0], tr: 0.1 }], { talk: [[s(131.68), s(132.35)]] })], items: [PILE],
  hud: [{ kind: "bubble", t0: s(131.66), t1: 9, x: 0.79, y: 0.24, to: [0.5, 0.42], size: 0.07, text: "Obviously." }], sfx: [] }));

export const ACT1: Beat[] = DEFS.map((x, i) => {
  const from = Math.round(x.at * 30), end = i + 1 < DEFS.length ? Math.round(DEFS[i + 1].at * 30) : ACT1_FRAMES, t0 = from / 30;
  const m = x.make((a) => Math.round((a - t0) * 1000) / 1000, (end - from) / 30); if (m.set === "gym_a") { // a person named on the floor of a small group is not also sitting in the stands
    const near = new Set((m.items ?? []).flatMap((it) => (it.kind === "crowd" ? (it.list as CrowdEntry[]).map((e) => e.who) : [])));
    m.items = [near.size && near.size <= 6 ? { ...STANDS, list: STANDS.list.filter((e) => !near.has(e.who)) } : STANDS, ...(m.items ?? [])]; }
  return { id: x.id, from, dur: end - from, ...m };
});
export const A1 = Object.fromEntries(ACT1.map((b) => [b.id, b.from])) as Record<string, number>;
