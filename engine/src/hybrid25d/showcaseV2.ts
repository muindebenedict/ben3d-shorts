// Hybrid25D v2 QA showcase: the v1.5 showcase beats re-cut with the v2 grammar plus three new beats that exercise the
// v2 systems (lighting bands, ambient FX, frame-in-frame, speech cards, stepping, focus haze, camera presets/shake).
// Same Beat[] manifest format: v1.5 beats stay valid. Render with style "v2" (Stage prop) - v1 comps stay untouched.
import { SHOWCASE, Beat } from "./showcase";
import { closeup, dollyIn, dutch, frame, handheld, highWide, impactShake, staticCam, withShake } from "./camera";

const by = (id: string) => SHOWCASE.find((b) => b.id === id)!;
const court = by("court"), balcony = by("balcony"), garage = by("garage"), walk = by("walk"), insert = by("insert"), finale = by("finale");
const MUM: [number, number, number] = [0.42, 3.45, 0.9], SON: [number, number, number] = [0.6, 0, 0.9], DAD: [number, number, number] = [-0.48, 0, -1.25];

const beats: Omit<Beat, "from">[] = [
  // 0: jump (action): the v1.5 court beat + impact shake on the landing and a whip out into the next shot
  { ...court, light: "day2", cam: withShake(court.cam!, impactShake(3.5, 0.035)), cam9: withShake(court.cam9!, impactShake(3.5, 0.035)), transition: { out: "whip", frames: 6, dir: -1 } },
  // 1: dialogue close-up: balcony end framing, slow dolly-in, golden band, focus haze, translation-style speech card
  { ...balcony, id: "v2_dialogue", dur: 120, light: "golden", dof: { amount: 0.7 },
    // tele close-up (reference dialogue grammar: head ~40-60 % of frame height, compressed background in focus haze)
    cam: dollyIn(closeup(MUM, { lens: "tele", yaw: 14, side: -0.12 }), 0.08), cam9: dollyIn(closeup(MUM, { lens: "tele", yaw: 14, port: true, size: "mcu" }), 0.08),
    actors: [{ ...balcony.actors![0], pour: undefined, blinks: [0.4, 2.6],
      keys: [{ t: 0, view: "front", expr: "smirk", arms: "relaxed", look: [0, 0] }, { t: 0.5, expr: "talk" }, { t: 2.9, expr: "happy", tr: 0.15 }], talk: [[0.5, 2.8]] }],
    captions: undefined, badges: undefined,
    speech: [{ t0: 0.45, t1: 3.6, actor: "mother", label: "MUM", small: "(to the flowers)", text: "They grow if you talk to them." }],
    transition: { in: "whip", frames: 6, dir: -1 } },
  // 2: rain / night band: Son alone on the court, worried, low dutch wide with handheld drift; rain FX + rim halo
  { id: "v2_rain", dur: 120, set: "court", light: "night_blue", fx: [{ kind: "rain", density: 1.1, wind: 0.16 }],
    cam: withShake(staticCam(dutch(frame(SON, { size: "mls", angle: "low", lens: "wide", yaw: 18 }), -6)), handheld(0.01, 0.6, 3)),
    cam9: withShake(staticCam(dutch(frame(SON, { size: "mls", angle: "low", lens: "wide", yaw: 18, port: true }), -6)), handheld(0.01, 0.6, 3)),
    actors: [{ id: "son", mode: "stand", prop: "basketball", path: [{ t: 0, p: SON }], blinks: [1.2, 3.1],
      keys: [{ t: 0, view: "three_quarter", facing: -1, expr: "worried", arms: "hold_ball", look: [-0.3, -0.2] }, { t: 1.6, look: [0.5, -0.4], tilt: -0.06, tr: 0.25 }] }],
    captions: [{ t0: 0.3, t1: 3.7, text: "Then the rain came." }], transition: { in: "dip", out: "flash", frames: 8 } },
  // 3: frame-in-frame: garage seen by the security camera (CCTV band, 12 fps stepped footage, brackets + clock + REC dot)
  { ...garage, id: "v2_cctv", dur: 120, light: "cctv",
    cam: staticCam(highWide(DAD, { yaw: -38 })), cam9: staticCam(highWide(DAD, { yaw: -38, port: true })),
    frame: [{ kind: "cctv", label: "CAM 02 \u00b7 GARAGE", clock: "23:41:07", fps: 12 }], captions: undefined, badges: undefined,
    actors: [{ ...garage.actors![0], keys: [{ t: 0, view: "three_quarter", facing: 1, expr: "deadpan", arms: "wrench", look: [0.6, 0.6] }, { t: 2.2, look: [-0.4, -0.5], tr: 0.12 }], talk: undefined }] },
  // 4: walk + blush (white-neck regression frame), characters on twos for the stroll, camera stays on ones
  { ...walk, step: 2, light: "day2" },
  // 5: inserts (side-dial leader regression frame)
  { ...insert },
  // 6: finale with a camcorder REC overlay ("home video" frame-in-frame)
  { ...finale, light: "day2", frame: [{ kind: "camcorder", clock: "18:02:44" }], title: { t: 0.35, text: "FAMILY WEEKEND", sub: "Hybrid 2.5D \u00b7 v2" } },
];
let at = 0;
export const SHOWCASE_V2: Beat[] = beats.map((b) => { const o = { ...b, from: at } as Beat; at += b.dur; return o; });
export const SHOWCASE_V2_FRAMES = at;
export const V2_AT = Object.fromEntries(SHOWCASE_V2.map((b) => [b.id, b.from])) as Record<string, number>;
