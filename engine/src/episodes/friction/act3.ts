// Act 3 of "What If You Could Control Your Friction Every Morning?" as Beat[] data: the science fair in Gym A, 2:01 PM.
// Times passed to s() are ABSOLUTE seconds of the Act 3 voice timeline (audio/03_act3_part1.mp3 at 0, audio/04_act3_part2.mp3 at
// 102.5; word timings: 02-videos/friction-ep1/act3_words.json); s() turns them into beat time.
import type { Beat } from "../../hybrid25d/showcase";
import { pathAt, type ActorKey, type ActorTrack, type PathKey } from "../../hybrid25d/performance";
import type { CamKey, V3 } from "../../hybrid25d/runtime";
import { frame, dollyIn, pullBack, orbitArc, trackFollow, withShake, impactShake, handheld, punchIn, staticCam, FrameOpts } from "../../hybrid25d/camera";
import { foregroundWipe, CrowdEntry, CrowdPose } from "../../hybrid25d/characters";
import { gymStands } from "../../hybrid25d/sets/school/anchors";
import { FAIR, fairY, RAMP_A } from "../../hybrid25d/sets/school/Act3Sets";
import { CUT_SIDE } from "../../hybrid25d/cutaway";
import { GYM_L } from "./bands";
import type { ItemSpec } from "../../hybrid25d/registry";
import { gliderNose, craterAt } from "../../hybrid25d/itemMath";

export const ACT3_FRAMES = 7090;                 // 236.33 s of voice at 30 fps (part 2 starts at 102.5 s)
export const ACT3_PART2 = 102.5;
export const ACT3_AUDIO = "audio/03_act3_part1.mp3 + audio/04_act3_part2.mp3 @ 102.5 s";
const YS = 0.9, S = -12, M = -14, L = -16, XL = -18; // sfx level under the voice (dB): S = hero hit, XL = bed
type Rel = (abs: number) => number;
type Make = (s: Rel, d: number) => Omit<Beat, "id" | "from" | "dur">;
const DEFS: { id: string; at: number; make: Make }[] = [];
const beat = (id: string, at: number, make: Make) => { DEFS.push({ id, at, make }); };
const stay = (p: V3): PathKey[] => [{ t: 0, p }];
const pts = (p: PathKey[]) => p.map((k) => ({ t: k.t, p: k.p }));
const cam = (pos: V3, look: V3, fov = 38): CamKey => ({ pos, look, fov });
const one = (who: string, pose: CrowdPose, x: number, z: number, o: Partial<CrowdEntry> = {}): CrowdEntry => ({ who, pose, path: stay([x, 0, z]), ...o });
const wipe = (k: CamKey, who: string, t0: number, t1: number, dir: 1 | -1 = 1) => ({ kind: "crowd", q: 0.5, order: 30, list: [foregroundWipe(k, { who, t0, t1, dir })] });
const talk = (id: string, x: number, y: number, to: [number, number], t0: number, t1: number, text: string, size?: number) => ({ kind: "bubble", id, x, y, to, t0, t1, text, size });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const onRamp = (x: number, z: number): V3 => [x, fairY(x), z];

// ------------------------------------------------ the fair floor ------------------------------------------------
const G = { set: "gym_fair", light: GYM_L }, GR = { set: "gym_fair_ramp", light: GYM_L }, GA = { set: "gym_aisle", light: GYM_L };
const LANE = FAIR.lane, SX = FAIR.sam.x, SZ = FAIR.sam.z, TOP = FAIR.sam.top + 0.001;
const SAM0: V3 = [SX - 1.02, 0, SZ + 0.45], YOU0: V3 = [SX + 1.4, 0, SZ + 0.18], FRESH: V3 = [-12.05, 0, 0.12];
const JH: V3 = [-7.0, 0, 1.95], J2: V3 = [-6.3, 0, 2.25], J3: V3 = [-5.6, 0, 1.95];
const CR = -14.25, CART: V3 = [CR - 0.74, fairY(CR), LANE], WEDGE: V3 = [CR + 0.085, fairY(CR + 0.085), LANE + 0.56];
const DEV_STAGE: V3 = [-16.1, FAIR.stage.h, 1.95], DEV_FLOOR: V3 = [-6.75, 0, 0.75];
const SAM_T = { mark: { kind: "tired" as const, keys: [{ t: 0, v: 1 }] } };
const you = (path: PathKey[], keys: ActorKey[], o: Partial<ActorTrack> = {}): ActorTrack => ({ id: "you", mode: "stand", path, keys, pack: { off: 0 }, ...o }); // the bag stays under Sam's table all act
const sam = (keys: ActorKey[], o: Partial<ActorTrack> = {}): ActorTrack => ({ id: "sam", mode: "stand", path: stay(SAM0), keys, ...SAM_T, ...o });
const devon = (path: PathKey[], keys: ActorKey[], o: Partial<ActorTrack> = {}): ActorTrack => ({ id: "devon", mode: "stand", path, keys, ...o });
const judge = (id: string, p: V3, keys: ActorKey[], o: Partial<ActorTrack> = {}): ActorTrack => ({ id, mode: "stand", path: stay(p), prop: "clipboard", keys, ...o });
const JUDGES = (k: ActorKey[] = [{ t: 0, facing: -1, expr: "deadpan", arms: "clipboard" }], o: Partial<ActorTrack> = {}) => [judge("judge_head", JH, k, o), judge("judge_2", J2, k.map((q) => ({ ...q, expr: q.expr === "deadpan" ? "calm" : q.expr })), o), judge("judge_3", J3, k, o)];
const FRESHMAN = (keys: ActorKey[] = [{ t: 0, facing: 1, expr: "worried", arms: "hold_front" }], o: Partial<ActorTrack> = {}): ActorTrack => ({ id: "nervous_freshman", mode: "stand", path: stay(FRESH), keys, calm: true, ...o });
// props with continuity: the cart on the ramp (wedge in), the open bucket on its crate, the glider on Sam's table, the bag under it
const VOL = (o: object = {}) => ({ kind: "volcano", path: stay(CART), tip: RAMP_A, ground: [{ t: 0, v: RAMP_A }], wob: 0.22, foam: 1.0, splash: 0.35, ...o });
const WEDGE_IN = (o: object = {}) => ({ kind: "wedge", at: WEDGE, a: RAMP_A, slope: FAIR.ramp.slope, ...o });
const BUCKET = (o: object = {}) => ({ kind: "bucket", at: FAIR.bubble.bucket, dir: -0.62, drop: 0.5, ...o });
const GX = SX - 0.33, GLIDER = (o: object = {}) => ({ kind: "glider_ramp", at: [GX, TOP, SZ + 0.17] as V3, ...o });
const GLIDE_AT: V3 = [GX, TOP, SZ + 0.17], TRAVEL = 0.0508; // two real inches
// the creep: three sticky little pulls, then nothing (the "measure" bracket reads the same keys)
const CREEP = (s: Rel) => [{ t: 0, v: 0 }, { t: s(52.45), v: 0 }, { t: s(52.9), v: 0.015 }, { t: s(53.05), v: 0.016 }, { t: s(53.5), v: 0.034 }, { t: s(53.65), v: 0.035 }, { t: s(54.25), v: TRAVEL }];
const BAG = { kind: "sprite", art: "pack", path: stay([SX + 0.55, 0, SZ - 0.02]), roll: [{ t: 0, v: 0.05 }], k: 0.86 };
const TH: V3 = [SX + 0.55, TOP, SZ + 0.18], SAM_TH: V3 = [TH[0] - 0.28, 0, SZ + 0.5], THERMOS = { kind: "thermos3d", at: TH };
const SCRAP = (o: object = {}) => ({ kind: "scrap_tuck", from: [TH[0] + 0.03, TOP + 0.03, TH[2] + 0.13] as V3, via: [TH[0] + 0.22, TOP + 0.09, TH[2] + 0.02] as V3, to: [TH[0] + 0.03, TOP, TH[2] - 0.075] as V3, t0: -2, t1: -1, w: 0.13, h: 0.1, roll: 0.16, yaw: 0.2, ...o }); // the last piece of her old booth, tucked behind the thermos
// Sam's table AFTER the demo: the glider stays where it died, two inches down its ramp. Every later shot that sees the table carries all three
const SAMS0: ItemSpec[] = [BAG, THERMOS, GLIDER()]; // before the demo
const SAMS: ItemSpec[] = [BAG, THERMOS, GLIDER({ run: [{ t: 0, v: TRAVEL }] })];
const BUBBLES = (o: object = {}) => ({ kind: "bubbles", at: [-11.9, 1.25, 0.3] as V3, n: 6, r: 0.2, drift: [0.28, 0.07], ...o });
const STANDS = { kind: "crowd", list: gymStands(5), q: 0.5, soft: 1.6, haze: 0.12, order: 7 };
const BROWSE = (v = 0) => ({ kind: "crowd", q: 0.75, soft: 1.3, haze: 0.06, list: [one("c_bob", "stand_watch", -5.2, 0.75, { v: 1 + v }), one("c_afro", "stand_watch", -2.9, 0.8, { v: 2 + v, flip: true }), one("c_dad", "stand_idle", -1.2, 0.9, { v: 3 }), one("marcus", "stand_watch", -3.9, 1.05, { v }), one("c_braids", "stand_watch", -12.9, 1.0, { v: 4 + v }), one("c_cap", "stand_idle", -14.0, -1.6, { v: 2 })] });
const FAIR_SET = (v = 0, extra: ItemSpec[] = []): ItemSpec[] => [STANDS, BROWSE(v), VOL(), WEDGE_IN(), BUCKET(), GLIDER(), BAG, THERMOS, BUBBLES(), ...extra];

// ============================================ Gym A, the fair and the wedge ============================================
beat("gym_wide", 0, (s) => ({ ...G, cam: { a: cam([-3.2, 6.4, 11.8], [-6.0, 1.0, -0.8], 50), b: cam([-3.6, 4.0, 10.6], [-6.6, 1.0, -0.6], 48), ease: "out" },
  items: FAIR_SET(), hud: [{ kind: "callout", at: [-4.2, 4.55, -8.43], x: 0.62, y: 0.12, t0: s(1.0), t1: s(2.25), text: "2:01 PM", sub: "presentations at 2", col: "#3E9CD8", size: 0.04 }],
  sfx: [] }));
beat("reflection", 2.3, (s, d) => { const p: PathKey[] = [{ t: 0, p: [-8.2, 0, 1.55] }, { t: d, p: [-7.5, 0, 1.55] }];
  return { ...G, cam: dollyIn(cam([-6.6, 0.32, 3.1], [-8.0, 0.18, 1.4], 34), 0.14), actors: [you(p, [{ t: 0, facing: 1, expr: "worried", arms: "relaxed" }, { t: s(5.5), expr: "shock", look: [0.2, -0.8] }], { mode: "walk" })],
    items: [...SAMS0, STANDS, VOL(), BROWSE(1)], hud: [{ kind: "streaks", n: 8, soft: true }], sfx: [{ t: s(2.7), type: "sneaker_chirp", gain_db: L, dur: 0.4 }] }; });
beat("ramp_tilt", 7.8, (s) => { const k = cam([-9.8, 0.55, 5.2], [-13.2, 0.4, 1.0], 40);
  return { ...GR, cam: { a: k, b: cam([-10.2, 1.6, 5.6], [-14.6, 1.5, 1.0], 40), ease: "inout" }, items: [...FAIR_SET(2), wipe(k, "c_dad", s(7.9), s(8.9), -1)],
    hud: [{ kind: "callout", at: [-16.35, 1.95, 0.1], x: 0.2, y: 0.14, t0: s(10.3), t1: 9, text: "DEVON'S", sub: "masterpiece", col: "#D8332A", size: 0.04 }], sfx: [] }; });
beat("volcano_hero", 12.22, (s, d) => ({ ...GR, cam: orbitArc(cam([-12.4, 0.7, 4.0], [-14.6, 1.6, 1.2], 42), 14, d), items: FAIR_SET(3),
  hud: [{ kind: "callout", at: [CART[0] + 0.74, 2.9, LANE], x: 0.76, y: 0.16, t0: s(12.9), t1: 9, text: "6 FT", sub: "bolted to an AV cart", col: "#FF8A4C", size: 0.04 }], sfx: [{ t: s(13.4), type: "foam_bubble", gain_db: XL, dur: 1.5 }] }));
beat("crater", 17.0, (s) => ({ ...GR, cam: dollyIn(cam([-13.3, 3.1, 2.9], [-14.75, 2.62, 1.2], 34), 0.18), items: [STANDS, VOL({ foam: 1.45, splash: 0.9, wob: 0.35 })],
  hud: [{ kind: "waves", at: [-14.75, 2.8, LANE], t0: s(17.1), t1: 9, n: 3 }], sfx: [{ t: s(17.0), type: "foam_bubble", gain_db: L, dur: 3.4 }] }));
beat("downhill", 21.0, (s, d) => ({ ...GR, cam: { a: cam([-13.6, 1.1, 5.2], [-14.0, 0.7, 1.2], 38), b: cam([-12.6, 0.9, 5.0], [-13.2, 0.55, 1.2], 38), ease: "inout" }, items: [STANDS, VOL(), WEDGE_IN(), BUCKET()],
  hud: [{ kind: "vectors", t0: s(22.4), t1: d, list: [{ from: [-14.85, fairY(-14.85) - 0.17, 2.02], to: [-13.6, fairY(-13.6) - 0.17, 2.02], label: "DOWNHILL", col: "#E8604C", ldx: -1.3, ldy: 0.09 }] }], sfx: [] }));
beat("wedge_macro", 24.36, (s, d) => ({ ...GR, dof: { amount: 0.5 }, cam: dollyIn(cam([WEDGE[0] + 0.55, WEDGE[1] + 0.2, WEDGE[2] + 0.85], [WEDGE[0], WEDGE[1] + 0.06, WEDGE[2]], 30), 0.16), items: [STANDS, VOL({ wob: 0.08 }), WEDGE_IN({ strain: s(25.0) })],
  hud: [{ kind: "callout", at: add(WEDGE, [0, 0.035, 0]), x: 0.22, y: 0.2, t0: s(25.2), t1: d, text: "THE WEDGE", sub: "one sad, tiny job", col: "#E0A21E" },
    { kind: "vectors", t0: s(26.5), t1: d, cap: 650, list: [{ from: add(WEDGE, [0.11, 0.005, 0.02]), to: add(WEDGE, [-0.12, 0.005 + 0.23 * FAIR.ramp.slope, 0.02]), label: "GRIP", col: "#3E9CD8" }] }], sfx: [{ t: s(25.0), type: "wood_creak", gain_db: L, dur: 1.2 }] }));
beat("devon_taps", 27.9, (s) => ({ ...GR, cam: dollyIn(cam([-13.0, 1.6, 5.6], [-15.4, 1.35, 1.6], 38), 0.08), actors: [devon(stay(DEV_STAGE), [{ t: 0, facing: 1, expr: "smirk", arms: "hips" }, { t: s(29.0), look: [0.6, -0.3] }, { t: s(30.0), arms: "tap", tr: 0.12 }, { t: s(30.9), arms: "hips" }]),
  you(stay([-11.4, 0, 1.9]), [{ t: 0, facing: -1, expr: "worried", arms: "relaxed", look: [-0.5, 0.4] }])], items: [STANDS, VOL({ wob: 0.22 }), WEDGE_IN(), BUBBLES()],
  sfx: [{ t: s(30.2), type: "tap_metal", gain_db: M }, { t: s(30.3), type: "wood_creak", gain_db: L, dur: 0.6 }] }));
beat("cheap_seats", 31.72, (s, d) => ({ ...GR, dof: { amount: 0.5 }, cam: dollyIn(frame(DEV_STAGE, { size: "mcu", scale: 0.95, yaw: 14, side: 0.16 }), 0.08), actors: [devon(stay(DEV_STAGE), [{ t: 0, facing: 1, expr: "smirk", arms: "point", look: [0.6, -0.4] }], { talk: [[s(31.75), s(33.1)]] })], items: [STANDS, VOL()],
  hud: [talk("d", 0.72, 0.22, [0.5, 0.4], s(31.7), d, "Stay in the\ncheap seats.", 0.062)], sfx: [] }));
beat("bubble_booth", 33.36, (s) => { const k = cam([-10.2, 1.55, 4.8], [-12.3, 1.05, 0.0], 40);
  return { ...G, cam: { a: k, b: cam([-10.6, 1.45, 4.4], [-12.4, 1.1, 0.0], 40), ease: "inout" }, actors: [FRESHMAN([{ t: 0, facing: 1, expr: "worried", arms: "hold_front" }, { t: s(35.6), look: [0.6, 0.2] }])],
    items: [...SAMS0, STANDS, VOL(), BUCKET(), BUBBLES({ n: 8 }), wipe(k, "judge_2", s(33.4), s(34.4), 1)], hud: [{ kind: "callout", at: [-12.85, 1.45, -0.62], x: 0.18, y: 0.14, t0: s(36.4), t1: 9, text: "GIANT BUBBLES", sub: "run by a nervous freshman", col: "#C2408A" }], sfx: [] }; });
beat("hoop_dip", 38.0, (s, d) => { const B = FAIR.bubble.bucket; return { ...G, dof: { amount: 0.5 }, cam: dollyIn(cam([B[0] + 0.7, B[1] + 0.75, B[2] + 1.25], [B[0], B[1] + 0.3, B[2]], 32), 0.12),
  items: [BUCKET(), { kind: "hoop", path: [{ t: 0, p: add(B, [0.05, 0.65, 0]) }, { t: s(38.6), p: add(B, [0.0, 0.26, 0]), ease: "inout" }, { t: s(40.2), p: add(B, [0.0, 0.26, 0]) }, { t: s(41.2), p: add(B, [0.05, 0.75, 0]), ease: "inout" }, { t: d, p: add(B, [0.1, 0.82, 0]) }], roll: [{ t: 0, v: 1.2 }, { t: s(41.0), v: 0.2 }], film: [{ t: s(40.6), v: 0 }, { t: s(41.0), v: 1 }], drip: true }],
  hud: [{ kind: "callout", at: add(B, [0, 0.3, 0.1]), x: 0.8, y: 0.62, t0: s(40.5), t1: d, text: "THICK PINK MIX", sub: "open bucket", col: "#C2408A" }], sfx: [{ t: s(38.7), type: "foam_bubble", gain_db: L, dur: 0.8 }] }; });
beat("eye_on_bucket", 42.38, (s, d) => { const B = FAIR.bubble.bucket; return { ...G, cam: dollyIn(cam([B[0] + 1.6, 1.25, B[2] + 3.6], [B[0] + 0.5, 0.75, B[2] + 0.1], 40), 0.1),
  actors: [sam([{ t: 0, facing: 1, expr: "deadpan", arms: "hold_front" }], { prop: "sam_notebook" })], items: [STANDS, BUCKET(), GLIDER(), BAG, THERMOS, BUBBLES()],
  hud: [{ kind: "callout", at: add(B, [0, 0.36, 0]), x: 0.55, y: 0.12, t0: s(42.6), t1: d, text: "KEEP AN EYE ON IT", col: "#E8604C" }], sfx: [] }; });

// ============================================ the judges and the glider ============================================
const walkIn = (p: V3, t0: number, t1: number, dx = 4.5): PathKey[] => [{ t: 0, p: [p[0] + dx, 0, p[2]] }, { t: t0, p: [p[0] + dx, 0, p[2]] }, { t: t1, p }];
beat("judges_walk", 44.14, (s, d) => { const k = cam([-1.0, 1.5, 6.6], [-3.4, 1.15, 1.9], 40); const W = (id: string, p: V3, o: number) => ({ id, mode: "walk" as const, prop: "clipboard" as const, path: [{ t: 0, p: [p[0] + 4.8, 0, p[2]] as V3 }, { t: d, p: [p[0] + 1.7 + o, 0, p[2]] as V3 }], keys: [{ t: 0, facing: -1 as const, expr: "deadpan", arms: "clipboard" as const }] });
  return { ...G, cam: trackFollow(k, [{ t: 0, p: [-0.4, 0, 2.1] }, { t: d, p: [-3.2, 0, 2.1] }]), actors: [W("judge_head", JH, 0), W("judge_2", J2, 0.1), W("judge_3", J3, 0.05)], items: [...SAMS0, STANDS, BROWSE(2)] , sfx: [{ t: s(44.3), type: "footsteps", gain_db: XL, dur: 3.5 }] }; });
beat("judges_stop", 47.88, (s) => ({ ...G, cam: dollyIn(cam([-6.4, 1.55, 6.9], [-8.0, 1.0, 0.6], 40), 0.06),
  actors: [...JUDGES([{ t: 0, facing: -1, expr: "deadpan", arms: "clipboard" }]).map((j, i) => ({ ...j, mode: "walk" as const, path: walkIn((j.path[0].p as V3), 0, s(48.6) + i * 0.12, 1.7) })), you(stay(YOU0), [{ t: 0, facing: -1, expr: "worried", arms: "relaxed" }, { t: s(48.7), arms: "hips", expr: "smirk" }]), sam([{ t: 0, facing: 1, expr: "worried", arms: "hold_front" }, { t: s(48.8), arms: "relaxed" }])],
  items: [STANDS, VOL(), GLIDER(), BAG, THERMOS, BUBBLES(), BUCKET()], sfx: [] }));
beat("glider_launch", 50.0, (s) => ({ ...G, dof: { amount: 0.45 }, cam: dollyIn(cam([SX - 0.2, 1.3, SZ + 2.6], [SX - 0.55, 0.92, SZ + 0.15], 36), 0.1),
  actors: [sam([{ t: 0, facing: 1, expr: "worried", arms: "offer", look: [0.5, -0.6] }, { t: s(50.7), arms: "tap", tr: 0.15 }]), you(stay(YOU0), [{ t: 0, facing: -1, expr: "calm", arms: "hips", look: [-0.5, -0.5] }])], items: [GLIDER({ put: [{ t: 0, v: 0.05 }, { t: s(50.6), v: 0 }] }), BAG, THERMOS],
  sfx: [{ t: s(50.7), type: "click_soft", gain_db: M }] }));
beat("two_inches", 52.24, (s, d) => { const run = CREEP(s); return { ...G, cam: dollyIn(cam([GX - 0.02, TOP + 0.17, SZ + 0.8], [GX - 0.1, TOP + 0.045, SZ + 0.17], 26), 0.08), items: [GLIDER({ run }), THERMOS],
  hud: [{ kind: "measure", from: gliderNose(GLIDE_AT, 0), to: gliderNose(GLIDE_AT, TRAVEL), run, max: TRAVEL, t0: s(52.5), tc: s(53.35), t1: d, text: "2 INCHES", sub: "same as last night", dx: 0.12, dy: 0.2 }], sfx: [{ t: s(52.3), type: "hum_low", gain_db: XL, dur: 1.6 }] }; });
beat("wobble_dies", 54.8, (s) => ({ ...G, cam: dollyIn(cam([GX + 0.12, TOP + 0.14, SZ + 0.6], [GX - 0.13, TOP + 0.075, SZ + 0.17], 26), 0.03), items: [GLIDER({ run: [{ t: 0, v: TRAVEL }], wob: [0.02, s(55.72)] }), THERMOS],
  hud: [{ kind: "measure", from: gliderNose(GLIDE_AT, 0), to: gliderNose(GLIDE_AT, TRAVEL), run: [{ t: 0, v: TRAVEL }], max: TRAVEL, t0: -1, t1: 9 }, { kind: "pop", text: "...", t0: s(55.8), t1: 9, x: 0.62, y: 0.3, size: 0.08, col: "#FFFFFF" }], sfx: [{ t: s(55.7), type: "click_soft", gain_db: L }] }));
beat("silence", 56.02, () => ({ ...G, cam: dollyIn(cam([-7.6, 1.45, 5.4], [-7.4, 1.25, 1.3], 40), 0.04), actors: [...JUDGES([{ t: 0, facing: -1, expr: "deadpan", arms: "clipboard", look: [-0.6, -0.4] }], { calm: true }), you(stay(YOU0), [{ t: 0, facing: -1, expr: "deadpan", arms: "relaxed" }]), sam([{ t: 0, facing: 1, expr: "deadpan", arms: "relaxed", look: [0.3, -0.5] }])],
  items: [STANDS, ...SAMS], sfx: [] }));
beat("stage_whisper", 57.98, (s) => { const k = cam([-12.2, 1.7, 5.4], [-15.4, 1.45, 1.6], 40);
  return { ...GR, cam: dollyIn(k, 0.08), actors: [devon(stay(DEV_STAGE), [{ t: 0, facing: 1, expr: "smirk", arms: "cover_mouth", look: [0.7, -0.3] }], { talk: [[s(59.0), s(61.9)]] })], items: [STANDS, VOL(), WEDGE_IN(), BUBBLES(), wipe(k, "c_scarf", s(58.0), s(59.0), 1)],
    hud: [{ kind: "waves", at: [DEV_STAGE[0] + 0.45, DEV_STAGE[1] + 1.25, DEV_STAGE[2]], t0: s(59.0), t1: 9, n: 3 }], sfx: [] }; });
beat("thrilling", 62.56, (s, d) => ({ ...GR, dof: { amount: 0.55 }, cam: punchIn(frame(DEV_STAGE, { size: "mcu", scale: 0.95, yaw: 14, side: 0.16 }), s(62.6), 0.2), actors: [devon(stay(DEV_STAGE), [{ t: 0, facing: 1, expr: "smirk", arms: "cover_mouth", look: [0.6, -0.4] }], { talk: [[s(62.58), s(63.6)]] })], items: [STANDS, VOL()],
  hud: [talk("d", 0.72, 0.24, [0.5, 0.4], s(62.55), d, "Thrilling.", 0.07)], sfx: [] }));
beat("shoulders_sink", 63.94, (s) => ({ ...G, dof: { amount: 0.5 }, cam: dollyIn(frame(SAM0, { size: "ms", scale: 0.86, yaw: 10, side: -0.14 }), 0.08), actors: [sam([{ t: 0, facing: 1, expr: "deadpan", arms: "relaxed" }, { t: s(64.5), expr: "worried", lid: 0.35, tilt: 0.05, tr: 0.4 }])], items: [STANDS, BUBBLES(), BUCKET(), ...SAMS], sfx: [] }));
beat("tired_look", 65.74, (s) => ({ ...G, dof: { amount: 0.6 }, cam: dollyIn(frame(SAM0, { size: "cu", scale: 0.86, yaw: 8, side: -0.1 }), 0.12), actors: [sam([{ t: 0, facing: 1, expr: "worried", lid: 0.3, arms: "relaxed", look: [0.2, -0.4] }, { t: s(67.5), lid: 0.4 }])], items: [BUBBLES()],
  hud: [{ kind: "callout", at: [SAM0[0] + 0.12, 1.42, SAM0[2]], x: 0.78, y: 0.2, t0: s(66.6), t1: 9, text: "2:14 A.M.", sub: "look", col: "#D9483A" }], sfx: [] }));
beat("panic", 69.12, (s) => ({ ...G, cam: withShake(punchIn(frame(YOU0, { size: "ms", scale: YS, yaw: -10, side: 0.14 }), s(69.2), 0.15), impactShake(s(69.2), 0.03)), actors: [you(stay(YOU0), [{ t: 0, facing: -1, expr: "shock", arms: "head_grab" }])], items: [...SAMS, STANDS],
  hud: [{ kind: "sparks", at: [YOU0[0], 1.45, YOU0[2]], t0: s(69.2), t1: s(70.4), n: 4 }], sfx: [{ t: s(69.2), type: "whoosh_fast", gain_db: L }] }));

// ============================================ the live friction demo ============================================
beat("floor_idea", 70.7, (s) => ({ ...G, cam: dollyIn(cam([-6.2, 0.95, 3.4], [-7.6, 0.8, 0.3], 38), 0.1), actors: [you(stay(YOU0), [{ t: 0, facing: -1, expr: "worried", arms: "relaxed", look: [-0.6, -0.3] }, { t: s(71.8), look: [0.3, -0.9] }])], items: [STANDS, ...SAMS], hud: [{ kind: "streaks", n: 6, soft: true }], sfx: [] }));
beat("backup_plan", 73.14, (s) => ({ ...G, dof: { amount: 0.5 }, cam: dollyIn(frame(YOU0, { size: "mcu", scale: YS, yaw: -12, side: 0.14 }), 0.12), actors: [you(stay(YOU0), [{ t: 0, facing: -1, expr: "worried", arms: "relaxed" }, { t: s(73.9), expr: "smirk", tr: 0.2 }])],
  hud: [{ kind: "pop", text: "10%", t0: s(74.0), t1: 9, x: 0.76, y: 0.28, size: 0.11, col: "#4DB3DE" }], sfx: [{ t: s(74.0), type: "ding", gain_db: L }] }));
const LEG: V3 = [SX + 0.93, 0, SZ + 0.295], PUSH_AT: V3 = [LEG[0] + 0.3, 0, LEG[2] + 0.06];
beat("step_past", 75.58, (s, d) => { const p: PathKey[] = [{ t: 0, p: YOU0 }, { t: s(76.9), p: [YOU0[0] + 0.05, 0, PUSH_AT[2] + 0.4], ease: "inout" }, { t: d, p: PUSH_AT }];
  return { ...G, cam: dollyIn(cam([-8.3, 1.35, 5.4], [-7.0, 1.0, 0.6], 40), 0.06), actors: [you(p, [{ t: 0, facing: 1, expr: "smirk", arms: "relaxed" }], { mode: "walk" }), ...JUDGES([{ t: 0, facing: -1, expr: "skeptical", arms: "clipboard" }], { calm: true })], items: [STANDS, ...SAMS], sfx: [] }; });
beat("crouch", 77.46, (s) => ({ ...G, cam: dollyIn(cam([-6.4, 0.7, 3.0], [-7.45, 0.55, 0.3], 36), 0.08), actors: [you(stay(PUSH_AT), [{ t: 0, facing: 1, expr: "smirk", arms: "relaxed", stance: "stand" }, { t: s(77.6), stance: "crouch", arms: "hips", tr: 0.2 }])], items: [...SAMS, STANDS], sfx: [{ t: s(77.6), type: "cloth_rustle", gain_db: L }] }));
beat("arms_wide", 78.4, (s) => ({ ...G, cam: dollyIn(cam([-6.0, 0.45, 3.4], [-7.4, 0.8, 0.3], 34), 0.1), actors: [you(stay(PUSH_AT), [{ t: 0, facing: 1, expr: "smirk", arms: "hips", stance: "crouch" }, { t: s(78.55), arms: "balance", expr: "proud", tr: 0.18 }])], items: [...SAMS, STANDS], sfx: [] }));
beat("dont_score", 80.2, (s, d) => ({ ...G, dof: { amount: 0.45 }, cam: dollyIn(frame(PUSH_AT, { size: "ms", scale: YS, yaw: -8, side: 0.12 }), 0.06), actors: [you(stay(PUSH_AT), [{ t: 0, facing: 1, expr: "proud", arms: "balance", stance: "crouch" }], { talk: [[s(80.22), s(81.6)]] })], items: [...SAMS, STANDS],
  hud: [talk("y", 0.64, 0.14, [0.555, 0.34], s(80.15), d, "Wait! Don't\nscore it yet!", 0.058)], sfx: [] }));
beat("live_demo", 81.82, (s, d) => ({ ...G, cam: dollyIn(cam([-8.4, 1.2, 4.9], [-6.75, 1.0, 0.4], 40), 0.06), actors: [you(stay(PUSH_AT), [{ t: 0, facing: 1, expr: "proud", arms: "balance", stance: "crouch" }], { talk: [[s(81.84), s(83.2)]] }), ...JUDGES([{ t: 0, facing: -1, expr: "skeptical", arms: "clipboard" }])], items: [...SAMS, STANDS],
  hud: [talk("y", 0.28, 0.17, [0.33, 0.42], s(81.8), d, "You haven't seen the\nlive friction demo!", 0.052)], sfx: [] }));
beat("judges_freeze", 83.5, (s) => ({ ...G, cam: dollyIn(cam([-8.6, 1.4, 4.1], [-6.4, 1.3, 2.1], 40), 0.06), actors: JUDGES([{ t: 0, facing: -1, expr: "skeptical", arms: "clipboard" }, { t: s(84.4), expr: "shock", tr: 0.12 }]), items: [STANDS], sfx: [] }));
beat("heads_turn", 85.42, (s) => ({ ...G, cam: { a: cam([-4.0, 2.2, 6.0], [-3.0, 1.5, -5.6], 44), b: cam([-7.0, 2.0, 6.0], [-8.5, 1.3, -5.6], 44), ease: "out" }, items: [...SAMS, STANDS, BROWSE(3)], sfx: [{ t: s(85.45), type: "whoosh_fast", gain_db: L }] }));
// the push: heel on the table leg (PUSH into the leg), the reaction sends you down the aisle (GLIDE): Newton 3 at the contact
beat("push_off", 86.74, (s, d) => ({ ...G, dof: { amount: 0.4 }, cam: dollyIn(frame(PUSH_AT, { size: "ls", angle: "low", yaw: -22, side: -0.1 }), 0.06),
  actors: [you([{ t: 0, p: PUSH_AT }, { t: s(87.4), p: PUSH_AT }, { t: d, p: [PUSH_AT[0] + 0.9, 0, PUSH_AT[2] + 0.12], ease: "in" }], [{ t: 0, facing: 1, expr: "proud", arms: "balance", stance: "crouch" }, { t: s(87.0), stance: "brace", tr: 0.2 }, { t: s(87.75), stance: "surf", tr: 0.15 }])], items: [...SAMS, STANDS],
  hud: [{ kind: "vectors", t0: s(87.1), t1: s(87.75), list: [{ from: [LEG[0] + 0.3, 0.26, LEG[2] - 0.07], to: [LEG[0] + 0.03, 0.26, LEG[2] - 0.07], label: "PUSH", labelAt: "from", col: "#E8604C" }] }, // the heel pushes the leg (-x) ...
    { kind: "vectors", t0: s(87.4), t1: d, list: [{ from: add(PUSH_AT, [0.2, 0.02, 0.6]), to: add(PUSH_AT, [1.0, 0.02, 0.66]), label: "GLIDE", col: "#3E9CD8" }] }], // ... the leg pushes back: you glide +x
  sfx: [{ t: s(87.4), type: "sneaker_chirp", gain_db: M, dur: 0.4 }] }));
beat("glide", 88.64, (s, d) => { const p: PathKey[] = [{ t: 0, p: [-6.3, 0, 0.6] }, { t: d, p: [-2.8, 0, 0.85] }], k = frame([-6.3, 0, 0.6], { size: "ls", angle: "low", lens: "wide", yaw: -28, side: 0.12 });
  return { ...G, cam: trackFollow(k, pts(p)), actors: [you(p, [{ t: 0, facing: 1, expr: "proud", arms: "balance", stance: "surf" }])], items: [...SAMS, STANDS, { kind: "crowd", q: 0.75, soft: 1.3, list: [one("c_bob", "cheer_hands_up", -4.6, -1.1, { v: 1 }), one("c_afro", "stand_watch", -2.4, 2.7, { v: 2, flip: true }), one("marcus", "cheer_hands_up", -3.6, -1.15, { v: 0 })] }],
    hud: [{ kind: "streaks", n: 10, soft: true }], vfx: [{ kind: "speed", t0: 0.2, t1: d, dir: 1 }], sfx: [{ t: 0.05, type: "slide_sweep", gain_db: M, dur: 3.6 }] }; });
beat("spin_circle", 92.46, (s, d) => { const c: V3 = [-2.2, 0, 1.45], R = 0.62, n = 9, p: PathKey[] = Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + (i / n) * 2 * Math.PI; return { t: (i / n) * Math.min(d, 2.0), p: [c[0] + R * Math.sin(a + Math.PI / 2) * 0 + R * Math.cos(a), 0, c[2] + R * Math.sin(a)] as V3 }; });
  return { ...G, cam: orbitArc(frame(c, { size: "ls", angle: "high", yaw: -30 }), 50, d), actors: [you(p, [{ t: 0, facing: 1, expr: "proud", arms: "balance", stance: "surf" }, { t: 0.45, facing: -1, tr: 0.08 }, { t: 0.9, facing: 1, tr: 0.08 }, { t: 1.35, facing: -1, tr: 0.08 }, { t: 1.8, facing: 1, tr: 0.08 }])], items: [STANDS],
    hud: [{ kind: "pop", text: "360°", t0: 0.9, t1: d, x: 0.17, y: 0.78, size: 0.1, col: "#3E9CD8" }], sfx: [{ t: 0.1, type: "whoosh_fast", gain_db: L }] }; });
beat("land", 94.6, (s, d) => { const LAND: V3 = [SX + 1.45, 0, 0.72], p: PathKey[] = [{ t: 0, p: [-5.6, 0, 1.3], ease: "out" }, { t: s(95.9), p: LAND }];
  return { ...G, cam: trackFollow(cam([-6.0, 1.75, 6.4], [-6.0, 0.85, 1.0], 40), pts(p)), actors: [you(p, [{ t: 0, facing: -1, expr: "proud", arms: "balance", stance: "surf" }, { t: s(95.9), stance: "stand", arms: "hips", tr: 0.25 }]), ...JUDGES([{ t: 0, facing: -1, expr: "shock", arms: "clipboard" }])], items: [STANDS, ...SAMS],
    hud: [{ kind: "callout", on: ["you", "shoe_near"], x: 0.24, y: 0.8, t0: s(96.2), t1: d, text: "0 STEPS", sub: "not one sole lifted", col: "#3E9CD8" }], sfx: [{ t: s(95.9), type: "sneaker_chirp", gain_db: L, dur: 0.3 }] }; });
beat("crowd_erupts", 98.42, (s) => ({ ...G, cam: withShake(dollyIn(cam([-4.4, 2.3, 4.2], [-4.2, 1.7, -6.6], 46), 0.05), impactShake(s(98.6), 0.025)), items: [{ ...STANDS, list: gymStands(5).map((c) => ({ ...c, pose: "cheer_hands_up" as CrowdPose })) }, { kind: "crowd", q: 0.8, list: [one("marcus", "cheer_hands_up", -4.9, -1.0, { v: 1 }), one("c_bob", "cheer_hands_up", -3.0, -1.1, { v: 0 })] }],
  hud: [{ kind: "pop", text: "WHOA!", t0: s(98.6), t1: 9, x: 0.3, y: 0.2, size: 0.1 }, { kind: "pop", text: "AGAIN!", t0: s(99.2), t1: 9, x: 0.72, y: 0.26, size: 0.085, col: "#FFFFFF", rot: 6 }], sfx: [{ t: s(98.5), type: "applause_small", gain_db: L, dur: 1.9 }] }));
beat("jaw_drop", 100.38, (s) => ({ ...GR, dof: { amount: 0.5 }, cam: punchIn(frame(DEV_STAGE, { size: "mcu", scale: 0.95, yaw: 10, side: 0.15 }), s(100.9), 0.22), actors: [devon(stay(DEV_STAGE), [{ t: 0, facing: 1, expr: "smirk", arms: "hips" }, { t: s(100.9), expr: "shock", arms: "relaxed", tr: 0.1 }])], items: [STANDS, VOL()], sfx: [{ t: s(100.95), type: "boing_small", gain_db: L }] }));

// ============================================ legend for five seconds ============================================
const LAND: V3 = [SX + 1.45, 0, 0.72];
beat("big_bow", 102.5, (s, d) => ({ ...G, cam: orbitArc(cam([-5.8, 1.1, 4.0], [-7.6, 0.95, 0.7], 40), -10, d), actors: [you(stay(LAND), [{ t: 0, facing: 1, expr: "proud", arms: "hips" }, { t: s(103.2), stance: "bow", arms: "relaxed", tr: 0.3 }, { t: s(104.4), stance: "stand", arms: "cheer", expr: "proud", tr: 0.3 }])], items: [STANDS, ...SAMS],
  sfx: [{ t: s(104.3), type: "applause_small", gain_db: XL, dur: 1.8 }] }));
beat("one_clap", 106.2, (s) => ({ ...G, dof: { amount: 0.5 }, cam: dollyIn(cam([-3.6, 1.3, 5.9], [-3.6, 1.05, 2.4], 40), 0.06), items: [STANDS, { kind: "crowd", q: 0.85, list: [one("c_puffs", "cheer_hands_up", -3.6, 2.45, { v: 0 }), one("c_locs", "stand_watch", -4.5, 2.35, { v: 1 }), one("c_hood", "stand_watch", -2.7, 2.4, { v: 2, flip: true })] }],
  hud: [{ kind: "pop", text: "clap", t0: s(106.25), t1: s(107.2), x: 0.48, y: 0.3, size: 0.08, col: "#FFFFFF" }, { kind: "pop", text: "x 10", t0: s(107.3), t1: 9, x: 0.66, y: 0.24, size: 0.1 }], sfx: [{ t: s(106.25), type: "clap_single", gain_db: M }, { t: s(107.3), type: "applause_small", gain_db: L, dur: 0.8 }] }));
beat("chanting", 108.2, (s, d) => { const k = cam([-5.2, 2.4, 5.4], [-4.6, 1.8, -6.6], 46);
  return { ...G, cam: dollyIn(k, 0.05), items: [...SAMS, { ...STANDS, list: gymStands(5).map((c) => ({ ...c, pose: "cheer_hands_up" as CrowdPose })) }, wipe(k, "c_grandpa", s(108.25), s(109.2), 1)],
    hud: [{ kind: "pop", text: "SPIN!", t0: s(109.8), t1: d, x: 0.28, y: 0.22, size: 0.09 }, { kind: "pop", text: "SPIN!", t0: s(110.3), t1: d, x: 0.68, y: 0.3, size: 0.09, rot: 6 }], sfx: [{ t: s(109.8), type: "clap_chant", gain_db: L, dur: 1.9 }] }; });
beat("legend", 111.78, (s, d) => ({ ...G, cam: dollyIn(cam([-6.4, 0.55, 3.2], [-7.55, 1.1, 0.7], 36), 0.12), actors: [you(stay(LAND), [{ t: 0, facing: -1, expr: "proud", arms: "cheer_one" }])], items: [...SAMS, STANDS],
  hud: [5, 4, 3, 2, 1].map((n, i) => ({ kind: "pop", text: `${n}`, t0: s(111.95) + i * 0.72, t1: s(111.95) + i * 0.72 + 0.66, x: 0.8, y: 0.22, size: 0.12, col: "#F7C533" })), sfx: [] }));
beat("glasses", 115.86, (s) => ({ ...G, dof: { amount: 0.55 }, cam: dollyIn(frame(JH, { size: "mcu", scale: 0.95, yaw: -12, side: -0.15 }), 0.08), actors: [judge("judge_head", JH, [{ t: 0, facing: -1, expr: "deadpan", arms: "clipboard" }, { t: s(116.8), arms: "adjust_glasses", tr: 0.18 }, { t: s(117.9), arms: "clipboard" }])], items: [...SAMS, STANDS], sfx: [] }));
beat("clipboard_flip", 118.32, (s) => ({ ...G, dof: { amount: 0.5 }, cam: dollyIn(frame(JH, { size: "ms", scale: 0.95, yaw: -10, side: -0.1 }), 0.06), actors: [judge("judge_head", JH, [{ t: 0, facing: -1, expr: "deadpan", arms: "clipboard" }, { t: s(118.5), arms: "shield", tr: 0.12 }, { t: s(118.9), arms: "clipboard", tr: 0.12 }])], items: [...SAMS, STANDS], sfx: [{ t: s(118.6), type: "paper_flip", gain_db: L }] }));
beat("looks_past", 119.4, (s) => ({ ...G, cam: { a: cam([-5.6, 1.45, 3.4], [-7.3, 1.2, 0.9], 40), b: cam([-5.7, 1.3, 3.2], [-8.9, 0.85, -0.2], 40), ease: "inout" }, actors: [you(stay(LAND), [{ t: 0, facing: -1, expr: "proud", arms: "hips" }, { t: s(120.4), expr: "worried" }]), judge("judge_head", JH, [{ t: 0, facing: -1, expr: "deadpan", arms: "clipboard", look: [-0.7, -0.4] }])], items: [STANDS, ...SAMS], sfx: [] }));
beat("fun_trick", 121.88, (s, d) => ({ ...G, dof: { amount: 0.5 }, cam: dollyIn(frame(JH, { size: "mcu", scale: 0.95, yaw: -12, side: -0.15 }), 0.06), actors: [judge("judge_head", JH, [{ t: 0, facing: -1, expr: "deadpan", arms: "clipboard" }, { t: s(123.4), arms: "clipboard", expr: "skeptical" }], { talk: [[s(121.9), s(122.6)], [s(123.0), s(124.6)]] })], items: [...SAMS, STANDS],
  hud: [talk("j", 0.3, 0.22, [0.5, 0.42], s(121.85), s(122.95), "Fun trick.", 0.07), talk("j2", 0.3, 0.22, [0.5, 0.42], s(122.98), d, "Now, what's the\nscience here?", 0.062)], sfx: [] }));

// ============================================ Devon and the notebook ============================================
beat("before_sam", 125.1, (s) => ({ ...G, dof: { amount: 0.45 }, cam: dollyIn(frame(SAM0, { size: "ms", scale: 0.86, yaw: 12, side: -0.12 }), 0.08), actors: [sam([{ t: 0, facing: 1, expr: "worried", arms: "hold_front", look: [0.5, 0] }, { t: s(125.8), arms: "talk_open", tr: 0.2 }], { prop: "sam_notebook" })], items: [...SAMS, STANDS, BUBBLES(), BUCKET()], sfx: [] }));
beat("devon_strolls", 126.9, (s, d) => { const p: PathKey[] = [{ t: 0, p: [-11.0, 0, 1.55] }, { t: d, p: DEV_FLOOR }], k = cam([-6.4, 1.4, 5.2], [-9.4, 1.05, 1.3], 40);
  return { ...G, cam: trackFollow(k, pts(p)), actors: [devon(p, [{ t: 0, facing: 1, expr: "smirk", arms: "pockets" }], { mode: "walk" }), sam([{ t: 0, facing: 1, expr: "worried", arms: "talk_open" }], { prop: "sam_notebook" })], items: [STANDS, ...SAMS, wipe(k, "c_beanie", s(127.0), s(127.9), -1)], sfx: [{ t: 0.1, type: "footsteps", gain_db: XL, dur: 1.6 }] }; });
beat("relax_maam", 128.52, (s, d) => ({ ...G, dof: { amount: 0.5 }, cam: dollyIn(frame(DEV_FLOOR, { size: "mcu", scale: 0.95, yaw: 10, side: 0.15 }), 0.06), actors: [devon(stay(DEV_FLOOR), [{ t: 0, facing: 1, expr: "smirk", arms: "talk_open", look: [0.5, 0] }], { talk: [[s(128.55), s(129.5)]] })], items: [...SAMS, STANDS],
  hud: [talk("d", 0.72, 0.22, [0.5, 0.4], s(128.5), d, "Relax, ma'am.", 0.066)], sfx: [] }));
beat("clown", 129.82, (s, d) => ({ ...G, cam: dollyIn(cam([-5.9, 1.4, 4.2], [-7.2, 1.15, 0.7], 40), 0.06), actors: [devon(stay(DEV_FLOOR), [{ t: 0, facing: -1, expr: "smirk", arms: "point", look: [-0.5, 0] }], { talk: [[s(129.84), s(132.1)]] }), you(stay(LAND), [{ t: 0, facing: 1, expr: "proud", arms: "hips" }])], items: [STANDS, ...SAMS],
  hud: [talk("d", 0.78, 0.2, [0.62, 0.4], s(129.8), d, "That booth is just\ncardboard carried\nby a clown.", 0.054)], sfx: [] }));
beat("kids_laugh", 132.86, (s) => ({ ...G, cam: dollyIn(cam([-3.1, 1.35, 5.8], [-3.2, 1.05, 2.4], 40), 0.05), items: [STANDS, { kind: "crowd", q: 0.85, list: [one("c_spiky", "gossip", -4.0, 2.4, { v: 0 }), one("c_puffs", "gossip", -3.2, 2.5, { v: 1, flip: true }), one("c_hood", "gossip", -2.4, 2.4, { v: 2 })] }],
  hud: [{ kind: "pop", text: "ha ha", t0: s(133.0), t1: 9, x: 0.4, y: 0.26, size: 0.07, col: "#FFFFFF" }], sfx: [] }));
beat("chuckle", 134.26, (s) => ({ ...G, dof: { amount: 0.5 }, cam: dollyIn(frame(LAND, { size: "mcu", scale: YS, yaw: -10, side: 0.14 }), 0.06), actors: [you(stay(LAND), [{ t: 0, facing: -1, expr: "smirk", arms: "hips" }, { t: s(134.5), expr: "proud", tilt: -0.04 }], { talk: [[s(134.4), s(135.8)]] })], items: [...SAMS, STANDS], sfx: [] }));
beat("glance_back", 136.2, (s) => ({ ...G, cam: dollyIn(frame(LAND, { size: "mcu", scale: YS, yaw: -14, side: 0.12 }), 0.14), actors: [you(stay(LAND), [{ t: 0, facing: -1, expr: "proud", arms: "hips" }, { t: s(136.8), facing: 1, expr: "calm", tr: 0.15 }, { t: s(137.6), expr: "worried" }])], items: [STANDS], sfx: [] }));
beat("not_laughing", 138.46, () => ({ ...G, dof: { amount: 0.6 }, cam: dollyIn(frame(SAM0, { size: "ms", scale: 0.86, yaw: 14, side: -0.12 }), 0.04), actors: [sam([{ t: 0, facing: 1, expr: "worried", lid: 0.3, arms: "hold_front", look: [0.1, -0.6] }], { prop: "sam_notebook", calm: true })], items: [...SAMS, STANDS, BUBBLES(), BUCKET()], sfx: [] }));
beat("notebook_shut", 140.38, (s) => ({ set: "insert", hud: [{ kind: "notebook", shut: s(141.2), view: [{ t: 0, x: 1000, y: 680, s: 0.72 }, { t: s(142.8), x: 760, y: 680, s: 0.8 }] }], sfx: [{ t: s(141.3), type: "paper_flip", gain_db: M }, { t: s(142.1), type: "book_thump", gain_db: L }] }));
beat("cover", 143.5, (s) => ({ set: "insert", hud: [{ kind: "notebook", cover: true, view: [{ t: 0, x: 500, y: 520, s: 0.95 }, { t: s(144.3), x: 560, y: 1000, s: 1.15 }, { t: s(146.2), x: 500, y: 470, s: 1.25 }] }], sfx: [] }));
beat("scrap", 148.88, (s) => ({ ...G, dof: { amount: 0.55 }, cam: dollyIn(frame(SAM0, { size: "mcu", scale: 0.86, yaw: 10, side: -0.12 }), 0.08), actors: [sam([{ t: 0, facing: 1, expr: "worried", lid: 0.3, arms: "relaxed", look: [0.3, -0.7] }, { t: s(149.2), arms: "offer", tr: 0.25 }], { prop: "scrap" })], items: [...SAMS], sfx: [{ t: s(149.3), type: "paper_rustle", gain_db: L }] }));
beat("behind_thermos", 151.38, (s, d) => ({ ...G, dof: { amount: 0.55 }, cam: dollyIn(cam([TH[0] + 0.62, 1.32, SZ + 2.1], [TH[0] - 0.12, 0.95, SZ + 0.2], 36), 0.12),
  actors: [sam([{ t: 0, facing: 1, expr: "worried", lid: 0.3, arms: "offer", look: [0.3, -0.7] }, { t: s(151.68), arms: "tuck", tr: 0.32 }, { t: s(152.45), arms: "tap", tr: 0.3 }], { prop: "scrap", propOff: s(152.1), path: stay(SAM_TH) })], items: [...SAMS, SCRAP({ t0: s(152.1), t1: s(152.5) })],
  hud: [{ kind: "callout", at: [TH[0] + 0.075, TOP + 0.075, TH[2] - 0.06], x: 0.78, y: 0.24, t0: s(152.6), t1: d, text: "HIDDEN", sub: "behind the silver tape", col: "#8A929C" }], sfx: [] }));
beat("grin_drops", 153.44, (s) => ({ ...G, dof: { amount: 0.6 }, cam: dollyIn(frame(LAND, { size: "cu", scale: YS, yaw: -10, side: 0.1 }), 0.1), actors: [you(stay(LAND), [{ t: 0, facing: 1, expr: "proud", arms: "hips" }, { t: s(153.9), expr: "worried", lid: 0.3, arms: "relaxed", tr: 0.5 }])], sfx: [] }));
beat("didnt_save", 155.8, () => ({ ...G, dof: { amount: 0.6 }, cam: dollyIn(frame(LAND, { size: "mcu", scale: YS, yaw: -6, side: 0.06 }), 0.03), actors: [you(stay(LAND), [{ t: 0, facing: 1, expr: "worried", lid: 0.3, arms: "relaxed", look: [0.2, -0.5] }], { calm: true })], items: [...SAMS, STANDS], sfx: [] }));
beat("invisible", 157.52, (s, d) => ({ ...G, cam: pullBack(cam([-7.4, 1.2, 3.0], [-8.4, 1.0, 0.3], 38), 0.4), actors: [you(stay(LAND), [{ t: 0, facing: 1, expr: "worried", lid: 0.3, arms: "relaxed" }]), sam([{ t: 0, facing: 1, expr: "worried", lid: 0.3, arms: "hold_front" }], { prop: "sam_notebook", calm: true })], items: [STANDS, ...SAMS, BUBBLES()],
  sfx: [] }));

// ============================================ let Sam explain ============================================
const SAM_UP: V3 = [SX - 0.15, 0, 0.82], YOU_BACK: V3 = [-10.3, 0, 1.4];
beat("turn_judges", 160.92, (s) => ({ ...G, cam: dollyIn(cam([-5.6, 1.4, 4.4], [-7.6, 1.1, 0.8], 40), 0.06), actors: [you(stay(LAND), [{ t: 0, facing: 1, expr: "worried", lid: 0.3, arms: "relaxed" }, { t: s(161.3), facing: 1, expr: "calm", tr: 0.15 }, { t: s(162.7), arms: "point", tr: 0.15, look: [-0.8, 0] }]), ...JUDGES()], items: [STANDS, ...SAMS], sfx: [] }));
beat("forget_sliding", 164.8, (s, d) => ({ ...G, dof: { amount: 0.5 }, cam: dollyIn(frame(LAND, { size: "mcu", scale: YS, yaw: 12, side: 0.2 }), 0.06), actors: [you(stay(LAND), [{ t: 0, facing: 1, expr: "calm", arms: "talk_open" }], { talk: [[s(164.82), s(166.3)]] })], items: [...SAMS, STANDS],
  hud: [talk("y", 0.74, 0.24, [0.46, 0.42], s(164.78), d, "Actually, forget\nthe sliding.", 0.062)], sfx: [] }));
beat("sam_built", 166.6, (s, d) => ({ ...G, cam: dollyIn(cam([-6.0, 1.35, 3.8], [-8.2, 1.05, 0.5], 40), 0.06), actors: [you(stay(LAND), [{ t: 0, facing: -1, expr: "proud", arms: "point" }], { talk: [[s(166.62), s(167.6)], [s(167.92), s(169.5)]] }), sam([{ t: 0, facing: 1, expr: "worried", lid: 0.3, arms: "hold_front" }, { t: s(168.2), expr: "shock", tr: 0.15 }], { prop: "sam_notebook" })], items: [STANDS, ...SAMS],
  hud: [talk("y", 0.76, 0.16, [0.62, 0.37], s(166.58), s(167.85), "Sam built\neverything.", 0.062), talk("y2", 0.76, 0.16, [0.62, 0.37], s(167.88), d, "Let Sam explain\nthe magnets.", 0.062)], sfx: [] }));
beat("sam_blinks", 170.06, (s) => ({ ...G, dof: { amount: 0.55 }, cam: dollyIn(frame(SAM0, { size: "mcu", scale: 0.86, yaw: 12, side: -0.12 }), 0.06), actors: [sam([{ t: 0, facing: 1, expr: "shock", arms: "hold_front" }], { prop: "sam_notebook", blinks: [s(170.3), s(170.9)] })], items: [...SAMS, BUBBLES()], sfx: [] }));
beat("sam_steps_up", 171.78, (s, d) => { const p: PathKey[] = [{ t: 0, p: SAM0 }, { t: s(172.5), p: SAM0 }, { t: d - 0.3, p: SAM_UP, ease: "inout" }];
  return { ...G, cam: dollyIn(cam([-6.6, 1.35, 4.6], [-8.6, 1.05, 0.6], 40), 0.06), actors: [sam([{ t: 0, facing: 1, expr: "calm", arms: "hold_front" }, { t: s(171.9), expr: "proud", tr: 0.3 }], { prop: "sam_notebook", path: p, mode: "walk" }), you(stay(LAND), [{ t: 0, facing: -1, expr: "calm", arms: "relaxed" }]), ...JUDGES()], items: [STANDS, ...SAMS, BUBBLES()], sfx: [] }; });
beat("step_back", 174.58, (s, d) => { const p: PathKey[] = [{ t: 0, p: LAND }, { t: d - 0.1, p: YOU_BACK, ease: "inout" }];
  return { ...G, cam: trackFollow(cam([-8.4, 1.35, 5.0], [-9.4, 1.05, 0.8], 40), pts(p)), actors: [you(p, [{ t: 0, facing: 1, expr: "calm", arms: "relaxed" }], { mode: "walk" }), sam([{ t: 0, facing: 1, expr: "proud", arms: "talk_open" }], { prop: "sam_notebook", path: stay(SAM_UP) })], items: [STANDS, ...SAMS, BUCKET(), BUBBLES()], sfx: [] }; });
beat("tiny_bow", 176.88, (s) => ({ ...G, cam: dollyIn(cam([-9.6, 1.1, 3.8], [-11.0, 0.95, 0.7], 38), 0.06), actors: [you(stay(YOU_BACK), [{ t: 0, facing: 1, expr: "calm", arms: "relaxed" }, { t: s(177.3), stance: "lean_in", tr: 0.3 }, { t: s(178.6), stance: "stand", tr: 0.3 }]), FRESHMAN([{ t: 0, facing: 1, expr: "worried", arms: "hold_front" }])], items: [...SAMS, STANDS, BUCKET(), BUBBLES()], sfx: [] }));

// ============================================ the spill ============================================
const TIP = 183.1, FLOOD0 = 187.92, SLIP = 202.95, KNOCK = 182.8, GOES = 186.42; // KNOCK / GOES: elbow meets rim, bucket goes over (on the locked sound cues)
const FRESH_IN: V3 = [-11.87, 0, 0.62]; // half a step nearer the lens than FRESH, so the elbow lands in front of the rim
const KNOCKED = (s: Rel) => ({ kind: "bucket_knock", at: FAIR.bubble.bucket, dir: -0.62, drop: 0.5, hit: s(KNOCK), go: s(GOES) });
const FLOOD = (o: object = {}) => ({ kind: "flood", at: [FAIR.bubble.bucket[0] + 0.45, 0, FAIR.bubble.bucket[2] + 0.35] as V3, t0: 0, dur: 5.2, dir: -0.55, len: 3.4, w: 2.6, n: 28, ...o });
beat("sneeze", 179.26, (s) => ({ ...G, dof: { amount: 0.5 }, cam: withShake(punchIn(frame(FRESH, { size: "ms", scale: 0.9, yaw: 10, side: -0.12 }), s(181.06), 0.2), impactShake(s(181.1), 0.03)),
  actors: [FRESHMAN([{ t: 0, facing: 1, expr: "worried", arms: "hold_front" }, { t: s(180.3), expr: "shock", arms: "cover_mouth", tilt: 0.12, tr: 0.25 }, { t: s(181.06), tilt: -0.22, tr: 0.08 }], { calm: false })], items: [BUCKET(), BUBBLES()],
  hud: [{ kind: "pop", text: "ACHOO!", t0: s(181.06), t1: 9, x: 0.7, y: 0.24, size: 0.11, rot: 8 }], sfx: [] }));
beat("elbow_clip", 182.38, (s) => { const B = FAIR.bubble.bucket; return { ...G, cam: withShake(dollyIn(cam([B[0] + 0.75, 1.0, B[2] + 2.35], [B[0] - 0.22, 0.82, B[2]], 36), 0.1), impactShake(s(KNOCK), 0.03)),
  actors: [FRESHMAN([{ t: 0, facing: 1, expr: "shock", arms: "cover_mouth", tilt: -0.2 }, { t: 0.06, arms: "elbow_back", tilt: 0.05, tr: 0.18 }, { t: s(KNOCK) - 0.1, arms: "elbow_jab", stance: "back_off", tilt: -0.16, tr: 0.1, ease: "linear" }, { t: s(KNOCK) + 0.32, arms: "shield", stance: "back_off", tilt: -0.08, look: [0.5, -0.5], tr: 0.25 }, { t: s(184.6), arms: "duck_cover", tr: 0.4 }], { path: [{ t: 0, p: FRESH_IN }, { t: s(KNOCK) - 0.14, p: FRESH_IN, ease: "in" }, { t: s(KNOCK), p: [FRESH_IN[0] + 0.12, 0, FRESH_IN[2]] }, { t: s(KNOCK) + 0.3, p: [FRESH_IN[0] + 0.12, 0, FRESH_IN[2]] }, { t: s(KNOCK) + 0.75, p: [FRESH_IN[0] - 0.12, 0, FRESH_IN[2]] }] })],
  items: [KNOCKED(s), BUBBLES()], hud: [{ kind: "burst", at: [B[0] - 0.19, B[1] + 0.33, B[2] + 0.1], t0: s(KNOCK), t1: s(KNOCK) + 0.3, n: 7, s: 0.55 }], sfx: [{ t: s(182.8), type: "plastic_knock", gain_db: M }] }; });
beat("bucket_tips", 186.36, (s) => { const B = FAIR.bubble.bucket; return { ...G, cam: dollyIn(cam([B[0] + 1.15, 0.75, B[2] + 1.9], [B[0] + 0.2, 0.42, B[2] + 0.05], 36), 0.12), items: [KNOCKED(s), FLOOD({ t0: s(FLOOD0) })], sfx: [{ t: s(186.5), type: "slosh", gain_db: M, dur: 1.4 }] }; });
beat("tidal_wave", 187.92, (s, d) => { const k = cam([-8.2, 0.85, 4.6], [-10.9, 0.4, 0.9], 40);
  return { ...G, step: 1, cam: dollyIn(k, 0.12), actors: [you(stay(YOU_BACK), [{ t: 0, facing: 1, expr: "calm", arms: "relaxed", look: [0.4, 0] }, { t: s(192.6), look: [-0.2, -0.9], expr: "worried" }])], items: [...SAMS, BUCKET({ tip: s(TIP), slow: 2.2 }), FLOOD({ t0: 0 }), BUBBLES()],
    hud: [{ kind: "callout", on: ["you", "shoe_near"], x: 0.78, y: 0.78, t0: s(192.8), t1: d, text: "BUBBLE MIX", sub: "under both soles", col: "#C2408A" }], sfx: [{ t: 0.1, type: "wave_swash", gain_db: M, dur: 5.5 }] }; });
beat("cut_10", 194.34, (s) => ({ set: "insert", hud: [{ kind: "cutaway", title: "YOUR SNEAKER, TWO FLOORS", sides: [CUT_SIDE.youShoe({ name: "WAX ONLY", chipPad: 22 }), CUT_SIDE.soapShoe({ chipPad: 22 })], t0: -0.05, from: [0.5, 0.8] }], sfx: [{ t: 0.05, type: "whoosh_fast", gain_db: L }] }));

// ============================================ the wedge ============================================
// the ramp: every actor on it carries `ground: "fair_ramp"`, so y is the height ABOVE the deck and soles, seat and shadow follow the slope
const RAMPED = { ground: "fair_ramp" }, SLIP_END: V3 = [YOU_BACK[0] - 0.4, 0, YOU_BACK[2]];
const KICK_X = -13.62, KICK_Z = 1.62, ON: V3 = [KICK_X, 0, KICK_Z], HIT = 213.1; // where he sits when the sole meets the thick end of the wedge
const BACKED: V3 = [-13.3, 0, 1.62], EDGE: V3 = [-12.95, 0, 1.68]; // on his feet a step below the cart, then backed down to the hop-off point
beat("heels_out", 202.6, (s, d) => ({ ...G, cam: withShake(dollyIn(frame(YOU_BACK, { size: "ls", angle: "low", yaw: 22, side: -0.2 }), 0.06), impactShake(s(SLIP), 0.05)), actors: [you([{ t: 0, p: YOU_BACK }, { t: s(204.5), p: YOU_BACK, ease: "in" }, { t: d, p: SLIP_END }], [{ t: 0, facing: 1, expr: "calm", arms: "relaxed" }, { t: s(SLIP), stance: "heels_out", arms: "flail", expr: "shock", tr: 0.12 }])], items: [...SAMS, FLOOD({ t0: -14.7 }), BUCKET({ tip: -19.5, slow: 2.2 })],
  hud: [{ kind: "vectors", t0: s(203.1), t1: s(204.55), list: [{ from: add(YOU_BACK, [0.4, 0.3, 0.12]), to: add(YOU_BACK, [0.95, 0.3, 0.12]), label: "HEELS OUT", col: "#E8604C" }] }, { kind: "vectors", t0: s(204.7), t1: 9, list: [{ from: add(YOU_BACK, [-0.8, 1.3, 0.12]), to: add(YOU_BACK, [-1.5, 1.3, 0.12]), label: "YOU SLIDE BACK", col: "#3E9CD8" }] }, { kind: "pop", text: "WHOOP!", t0: s(203.0), t1: s(204.6), x: 0.72, y: 0.22, size: 0.1 }], sfx: [{ t: s(SLIP), type: "sneaker_squeal", gain_db: S, dur: 0.6 }] }));
beat("pinwheel", 206.5, (s, d) => { const p: PathKey[] = [{ t: 0, p: SLIP_END, ease: "in" }, { t: d, p: [-12.15, 0, 1.6] }];
  return { ...G, cam: trackFollow(frame(SLIP_END, { size: "ls", yaw: 10, side: -0.2 }), pts(p)), actors: [you(p, [{ t: 0, facing: 1, expr: "shock", arms: "flail", stance: "heels_out" }, { t: 0.6, stance: "sit_floor", tr: 0.2 }], RAMPED)], items: [...SAMS, FLOOD({ t0: -18.6 }), BUCKET({ tip: -23.4, slow: 2.2 }), STANDS], hud: [{ kind: "streaks", n: 8, soft: true }], vfx: [{ kind: "speed", t0: 0.1, t1: d, dir: -1 }], sfx: [{ t: 0.1, type: "slide_sweep", gain_db: M, dur: 1.6 }] }; });
beat("up_the_ramp", 208.6, (s, d) => { const p: PathKey[] = [{ t: 0, p: [-12.15, 0, 1.6] }, { t: s(HIT - 0.1), p: ON, ease: "out" }], q: PathKey[] = [{ t: 0, p: onRamp(-12.15, 1.6) }, { t: s(210.0), p: onRamp(-12.98, 1.61) }, { t: s(HIT - 0.1), p: onRamp(KICK_X, KICK_Z) }];
  return { ...GR, cam: withShake(trackFollow(frame([-12.15, 0.05, 1.6], { size: "ls", yaw: 16, side: -0.3 }), pts(q)), impactShake(s(HIT), 0.03)), actors: [you(p, [{ t: 0, facing: 1, expr: "shock", arms: "flail", stance: "sit_floor" }, { t: s(209.3), facing: -1, tr: 0.3 }, { t: s(211.9), stance: "sit_chamber", tr: 0.45 }, { t: s(HIT) - 0.13, stance: "sit_kick", arms: "brace_back", tr: 0.13, ease: "in" }], RAMPED)], items: [VOL(), WEDGE_IN({ strain: s(HIT) }), STANDS],
    hud: [{ kind: "vectors", t0: s(HIT), t1: d, list: [{ from: [WEDGE[0] + 0.42, WEDGE[1] + 0.3, WEDGE[2]], to: [WEDGE[0] + 0.13, WEDGE[1] + 0.12, WEDGE[2]], label: "KICK", col: "#E8604C" }] }, { kind: "burst", at: add(WEDGE, [0.085, 0.05, 0.05]), t0: s(HIT), t1: s(HIT) + 0.3, n: 6, s: 0.45 }], sfx: [{ t: 0.1, type: "slide_sweep", gain_db: M, dur: 2.2 }] }; });
const KICKER = (more: ActorKey[] = []) => you(stay([KICK_X, 0, 1.7]), [{ t: 0, facing: -1, expr: "shock", arms: "brace_back", stance: "sit_kick" }, ...more], RAMPED); // his sole stays on the wedge until it gives
beat("crack", 215.68, (s) => ({ ...GR, cam: withShake(staticCam(cam([WEDGE[0] + 0.5, WEDGE[1] + 0.2, WEDGE[2] + 0.8], [WEDGE[0], WEDGE[1] + 0.06, WEDGE[2]], 30)), impactShake(0.02, 0.06)), actors: [KICKER()], items: [VOL({ wob: 0.1 }), WEDGE_IN({ crack: 0.05 })],
  hud: [{ kind: "burst", at: add(WEDGE, [0, 0.05, 0]), t0: 0.02, t1: 0.4, n: 6, s: 0.7 }, { kind: "pop", text: "CRACK.", t0: 0.04, t1: 9, x: 0.3, y: 0.24, size: 0.12, rot: -5 }], sfx: [{ t: 0.02, type: "wood_crack", gain_db: S }] }));
beat("splinters", 216.04, (s, d) => ({ ...GR, step: 1, cam: dollyIn(cam([WEDGE[0] + 0.7, WEDGE[1] + 0.25, WEDGE[2] + 1.0], [WEDGE[0] + 0.2, WEDGE[1] + 0.06, WEDGE[2]], 32), 0.1), actors: [KICKER([{ t: 0.35, stance: "sit_floor", tr: 0.3 }])], items: [VOL({ wob: 0.12 }), { ...WEDGE_IN({ crack: -0.36 }) }], sfx: [] }));
beat("groan", 218.76, (s, d) => ({ ...GR, cam: dollyIn(cam([-9.6, 1.95, 7.0], [-13.4, 1.25, 0.6], 44), 0.04), actors: [you([{ t: 0, p: ON }, { t: s(220.7), p: ON }, { t: s(221.5), p: BACKED }], [{ t: 0, facing: -1, expr: "shock", arms: "brace_back", stance: "sit_kick" }, { t: 0.1, stance: "sit_floor", tr: 0.3 }, { t: s(219.65), look: [-0.4, 0.6] }, { t: s(220.65), stance: "back_off", arms: "shield", tr: 0.45 }], RAMPED)], items: [...SAMS, VOL({ wob: 0.3 }), WEDGE_IN({ crack: -3.0 }), STANDS, FLOOD({ t0: -30 })],
  hud: [{ kind: "waves", at: [CART[0] - 0.62, CART[1] + 0.36, LANE + 0.6], t0: s(219.6), t1: 9, n: 3, a: 196, spread: 80, r: 0.85 }], sfx: [{ t: s(219.6), type: "metal_groan", gain_db: M, dur: 2.4 }] }));

// ============================================ the runaway volcano ============================================
const HOP0 = 226.6, ERUPT = 227.75, LANDED: V3 = [-12.2, 0, 2.65], STAGGER: V3 = [-11.75, 0, 2.9], CHASE0: V3 = [-10.9, 0, 2.9]; // he jumps off the near side before the front casters arrive, staggers, then runs after it
const ROLL0 = 222.38, FOOT_X = FAIR.ramp.foot, PIV = CART[0];
const FOOT_T = 5.3, rollPath = (t0: number): PathKey[] => [{ t: 0, p: CART }, { t: t0, p: CART, ease: "in" }, { t: t0 + 0.9, p: [PIV + 0.22, fairY(PIV + 0.74 + 0.22), LANE], ease: "in" }, { t: t0 + FOOT_T, p: [FOOT_X - 0.74, 0, LANE] }, { t: t0 + 12.2, p: [SX - 0.2, 0, 0.95] }];
const TIPK = (t0: number) => [{ t: 0, v: RAMP_A }, { t: t0 + FOOT_T, v: 0, tr: 0.9 }];
const ROLLING = (t0: number, o: object = {}) => ({ ...VOL({ path: rollPath(t0), wob: 0.9, foam: 1.3, splash: 0.9, tip: undefined, tipK: TIPK(t0), ground: [{ t: 0, v: RAMP_A }, { t: t0 + FOOT_T, v: 0, tr: 0.05 }] }), ...o });
beat("lurch", 222.38, (s, d) => ({ ...GR, cam: withShake(dollyIn(cam([-11.9, 1.15, 5.0], [-14.0, 1.2, 1.2], 40), 0.06), impactShake(s(224.4), 0.04)), actors: [you([{ t: 0, p: BACKED }, { t: s(224.5), p: BACKED, ease: "inout" }, { t: d, p: EDGE }], [{ t: 0, facing: -1, expr: "shock", arms: "shield", stance: "back_off", look: [-0.3, 0.5] }], { ...RAMPED, mode: "walk", backstep: true })], items: [ROLLING(s(224.3)), STANDS, WEDGE_IN({ crack: -7 })],
  sfx: [{ t: s(224.4), type: "metal_groan", gain_db: M, dur: 1.0 }, { t: s(224.6), type: "caster_roll", gain_db: L, dur: 1.4 }] }));
beat("erupts", 226.02, (s, d) => { const t0 = 224.3 - 226.02, p = rollPath(t0), tipK = TIPK(t0), C = (t: number, pos: V3, look: V3, fov: number) => { const o = pathAt(p, t)[0] - CART[0]; return cam([pos[0] + o, pos[1], pos[2]], [look[0] + o, look[1], look[2]], fov); };
  return { ...GR, cam: withShake({ a: C(0, [-11.2, 1.2, 5.7], [-13.0, 1.15, 1.3], 42), ease: "linear", keys: [{ t: s(227.55), k: C(s(227.55), [-11.1, 1.1, 6.0], [-13.0, 1.3, 1.3], 43), ease: "out" }, { t: s(228.15), k: C(s(228.15), [-11.0, 1.0, 7.0], [-12.9, 2.15, 1.3], 46), ease: "linear" }], b: C(d, [-11.2, 1.05, 7.2], [-12.9, 2.0, 1.3], 46) }, handheld(0.02, 1.3, 7), impactShake(s(ERUPT), 0.06)),
    actors: [you([{ t: 0, p: EDGE }, { t: s(HOP0), p: EDGE }, { t: s(HOP0) + 0.6, p: LANDED, ease: "out" }, { t: s(HOP0) + 1.15, p: STAGGER }, { t: s(228.5), p: STAGGER, ease: "in" }, { t: d, p: CHASE0 }],
      [{ t: 0, facing: -1, expr: "shock", arms: "shield", stance: "back_off" }, { t: s(HOP0) - 0.22, stance: "crouch", tr: 0.18 }, { t: s(HOP0), stance: "leap", arms: "flail", tr: 0.1 }, { t: s(HOP0) + 0.6, stance: "crouch", arms: "balance", tr: 0.1 }, { t: s(ERUPT) + 0.05, stance: "back_off", arms: "duck_cover", look: [-0.2, 0.8], tr: 0.2 }, { t: s(228.45), facing: 1, stance: "stand", arms: "relaxed", tr: 0.15 }], { ...RAMPED, mode: "run", hop: { t0: s(HOP0), t1: s(HOP0) + 0.6, h: 0.3 } })],
    items: [...SAMS, ROLLING(t0, { foam: 1.6, splash: 1.8 }), { kind: "plume", path: p, tipK, t0: s(ERUPT) }, STANDS, FLOOD({ t0: -40 })],
    hud: [{ kind: "burst", at: craterAt(p, tipK, 0, s(ERUPT)), t0: s(ERUPT), t1: s(ERUPT) + 0.5, n: 8, s: 1.1 }], sfx: [{ t: s(227.8), type: "foam_burst", gain_db: S, dur: 1.2 }] }; });
const PATH_SEG: { from: V3; to: V3; label: string; col: string }[] = [{ from: [FOOT_X + 0.3, 0.4, LANE], to: [SX + 0.1, 0.9, SZ + 0.45], label: "", col: "#FF8A4C" }, { from: [SX + 0.6, 0.6, 0.9], to: [FAIR.judges.x - 1.2, 0.9, FAIR.judges.z + 0.4], label: "", col: "#FF8A4C" }, { from: [FAIR.judges.x + 1.2, 0.9, FAIR.judges.z + 0.2], to: [FAIR.podium[0], 0.9, FAIR.podium[2] + 0.3], label: "", col: "#FF8A4C" }];
const PATH_HUD = (t0: number, first: number, last: number) => ({ kind: "vectors", t0, list: PATH_SEG.slice(first, last) }); // the runaway line: Sam's display, then the judges, then the podium
beat("aim_sam", 229.62, (s, d) => ({ ...G, cam: dollyIn(cam([-7.6, 2.6, 6.4], [-10.0, 0.8, 0.4], 44), 0.06), actors: [you([{ t: 0, p: CHASE0, ease: "out" }, { t: 1.1, p: [CHASE0[0] + 1.0, 0, 2.7] }], [{ t: 0, facing: 1, expr: "shock", arms: "relaxed" }, { t: 1.05, arms: "point", stance: "lean_in", tr: 0.2 }], { mode: "run" }), sam([{ t: 0, facing: 1, expr: "proud", arms: "talk_open" }, { t: s(230.6), expr: "shock", facing: -1, tr: 0.15 }], { prop: "sam_notebook", path: stay(SAM_UP) })], items: [ROLLING(224.3 - 229.62, { foam: 1.5, splash: 1.5 }), { kind: "plume", path: rollPath(224.3 - 229.62), tipK: TIPK(224.3 - 229.62), t0: ERUPT - 229.62, tail: 0.4 }, STANDS, ...SAMS],
  hud: [PATH_HUD(s(229.7), 0, 1), { kind: "callout", at: [SX + 0.45, 0.9, SZ], x: 0.7, y: 0.85, t0: s(230.5), t1: d, text: "SAM'S DISPLAY", sub: "fragile", col: "#FF8A4C" }], sfx: [] }));
beat("aim_all", 232.18, (s, d) => ({ ...G, cam: { a: cam([-2.0, 7.4, 12.6], [1.0, 0.6, -1.4], 50), b: cam([0.0, 7.0, 12.0], [2.4, 0.6, -1.6], 50), ease: "inout" }, items: [...SAMS, STANDS, ROLLING(224.3 - 232.18, { foam: 1.5, splash: 1.6 }), { kind: "crowd", q: 0.8, list: [one("judge_head", "judge_react", FAIR.judges.x - 1.0, FAIR.judges.z - 0.7, { v: 0 }), one("judge_2", "judge_react", FAIR.judges.x, FAIR.judges.z - 0.75, { v: 1 }), one("judge_3", "judge_react", FAIR.judges.x + 1.0, FAIR.judges.z - 0.7, { v: 2 })] }],
  hud: [PATH_HUD(-1, 1, 3), { kind: "callout", at: [FAIR.judges.x, 0.9, FAIR.judges.z], x: 0.62, y: 0.14, t0: s(232.3), t1: d, text: "JUDGES' TABLE", col: "#FF8A4C", size: 0.036 }, { kind: "callout", at: [FAIR.podium[0], 0.9, FAIR.podium[2]], x: 0.86, y: 0.3, t0: s(233.6), t1: d, text: "TROPHY PODIUM", col: "#FF8A4C", size: 0.036 }], sfx: [] }));
// the last shot is the cold open's own framing (Act 1 "behind_you"): the same kid shouts, so Act 4 cuts straight into the chase
beat("behind_you", 234.84, (s) => { const at: V3 = [-1.9, 0, -1.7], o: FrameOpts = { yaw: -10, scale: 0.93, side: 0.2 }, k0 = frame(at, { ...o, size: "ms" }), k1 = frame(at, { ...o, size: "mcu" });
  return { ...G, cam: { a: k0, keys: [{ t: 0.05, k: k0, ease: "snap" }, { t: 0.2, k: k1, ease: "linear" }], b: k1 },
    actors: [{ id: "screamer", mode: "stand", path: stay(at), keys: [{ t: 0, facing: 1, expr: "shock", arms: "relaxed" }, { t: 0.04, arms: "shout", tr: 0.12 }], talk: [[s(234.86), s(235.5)]] }], items: [{ kind: "crowd", list: [one("c_bob", "scared", -4.7, -2.6, { v: 1 }), one("c_afro", "scared", -3.9, -2.75, { v: 2 }), one("c_braids", "scared", -3.2, -2.6, { v: 3, flip: true })] }],
    hud: [{ kind: "burst", at: [at[0] + 0.45, 1.25, at[2]], t0: s(234.9), t1: s(235.6), a0: -30, a1: 45, n: 4, s: 0.9 }, { kind: "bubble", t0: s(234.84), t1: 9, x: 0.77, y: 0.2, to: [0.45, 0.4], size: 0.075, text: "Behind you!" }], sfx: [] }; });
void S; void M; void L;

export const ACT3: Beat[] = DEFS.map((x, i) => {
  const from = Math.round(x.at * 30), end = i + 1 < DEFS.length ? Math.round(DEFS[i + 1].at * 30) : ACT3_FRAMES, t0 = from / 30;
  const m = x.make((a) => Math.round((a - t0) * 1000) / 1000, (end - from) / 30);
  // no dead-frozen holds: every 3D shot without its own shake gets a slow, tiny drift on top of its move
  if (m.cam && !m.cam.shake?.some((k) => k.kind === "handheld")) m.cam = withShake(m.cam, handheld(0.006, 0.45, i + 1));
  return { id: x.id, from, dur: end - from, ...m };
});
export const A3 = Object.fromEntries(ACT3.map((b) => [b.id, b.from])) as Record<string, number>;
