// Kit 3 motion and lip-sync smoke test: 15 s, 8 shots, 16:9. Pure data (no React), so scripts/h25-smoke-motion.mjs can measure it.
// Every id comes from rules/HYBRID-25D-V3.md. The voice is synthetic (tools/voice/espeak_words.py); words.json holds its real times.
import type { Beat } from "../../hybrid25d/showcase";
import type { ActorKey, ActorTrack } from "../../hybrid25d/performance";
import { frame, trackFollow, withShake, impactShake } from "../../hybrid25d/camera";
import { castPresets } from "../../hybrid25d/characters";
import * as K from "../../hybrid25d/kit3";
import WORDS from "../../../../02-videos/kit3-smoke/words.json";

type V3 = [number, number, number];
const V = (x: number, y = 0, z = 0): V3 => [x, y, z];
const act = (id: string, p: V3, key: Partial<ActorKey> = {}, tr: Partial<ActorTrack> = {}): ActorTrack => ({ id, mode: "stand", path: [{ t: 0, p }], keys: [{ t: 0, facing: 1, expr: "calm", arms: "relaxed", ...key }], ...tr });
export const words = K.wordsOf(WORDS as never);
const S = K.place3("street3"), HERO = V(1.92);

// shot lengths in frames; the talk shots are cut 0.07-0.09 s before a phrase starts
const LEN = { run: 57, stop: 48, talk: 71, gesture: 67, cab: 51, inside: 45, dog: 48, crowd: 63 };
const at = (id: keyof typeof LEN) => { let f = 0; for (const [k, n] of Object.entries(LEN)) { if (k === id) return f; f += n; } return f; };
const sec = (id: keyof typeof LEN) => at(id) / 30, D = (id: keyof typeof LEN) => LEN[id] / 30;

export const RUN = [{ t: 0, p: V(-6) }, { t: D("run"), p: V(1.0) }];                       // 3.7 m/s
export const BRAKE = [{ t: 0, p: V(1.0), ease: "out" as const }, { t: 0.5, p: HERO }];             // starts at the same 3.7 m/s
const cabA = { type: "taxi" as const, lhd: true, path: [{ t: 0, p: V(-7.7, -0.12, 2.6) }, { t: D("cab"), p: V(0.8, -0.12, 2.6) }] };   // 5 m/s
const BUMP = 0.6, CABIN = K.SPOT3.taxi_cabin3, BELTED = { salesman: { role: "salesman", override: { outfit: { base: "suit_tie" as const, overlays: ["seat_belt" as const] } } } };
const driver = (v: { type: "taxi"; path: { t: number; p: V3 }[] }): ActorTrack => ({ id: "salesman", mode: "stand", pull: 0.2, path: K.rideTrack(v, 1, { who: "salesman", cast: castPresets }), keys: [{ t: 0, facing: 1, expr: "smug", arms: "wheel_side", stance: "drive" }] });
const talk = (id: "talk" | "gesture", from: number, to: number) => K.castSpeech(words, [{ id: "you", from, to, mood: "scared", stress: ["map", "big"] }], sec(id)).you;

const wideStop = frame(HERO, { size: "mls", yaw: -20, side: 0.04 }), nearStop = frame(HERO, { size: "ms", yaw: -20, side: 0.04 });
const CROWD: [string, V3, Partial<ActorKey>, string][] = [
  ["nurse", V(-0.5, 0, -0.5), { arms: "hips" }, "terrified"], ["gamer", V(0.62, 0, -0.75), { expr: "bored" }, "dumbfounded"],
  ["granny", V(2.88, 0, -0.55), { expr: "stern", facing: -1 }, "startled"], ["punk", V(3.62, 0, -0.62), { arms: "hips", facing: -1 }, "delighted"], ["courier", V(4.72, 0, -0.5), { facing: -1 }, "panicked"] ];
export const CROWD_ACTS = K.crowdAct(CROWD.map((c) => c[0]), { do: "take", t: 0.5, d: 1.5 });
const crowdNear = frame(V(2.15, 0, -0.2), { size: "ls", yaw: 6 }), crowdCam = { ...crowdNear, pos: crowdNear.pos.map((x, i) => crowdNear.look[i] + (x - crowdNear.look[i]) * 1.2) as V3 };

const SHOTS: Record<keyof typeof LEN, Omit<Beat, "id" | "from" | "dur">> = {
  // 1 locomotion: sprint in profile, camera tracks
  run: { ...S, cam: K.cam3.side(RUN, { dir: 1 }), actors: [act("you", RUN[0].p, { expr: "panicked" }, { mode: "walk", gait: "sprint", path: RUN })] },
  // 2 brake, startled take, push-in on the face
  stop: { ...S, cam: withShake({ a: wideStop, b: nearStop, ease: "inout", keys: [{ t: 0.9, k: wideStop, ease: "inout" }] }, impactShake(0.3, 0.03)),
    actors: [act("you", HERO, { expr: "panicked" }, { mode: "walk", gait: "sprint", path: BRAKE, acts: [{ do: "sudden_stop", t: 0.26, d: 0.6, k: 0.9 }, { do: "take", t: 0.82, d: 1.1, k: 0.8, expr: "startled" }] })],
    items: [{ kind: "fx3", fx: "skid_dust", at: V(1.75, 0, -0.1), t0: 0.28, t1: 0.66, order: 4 }] },
  // 3 lip-sync close-up: plosives, then a pause with the mouth shut
  talk: { ...S, cam: K.cam3.breathe(K.cam3.face(HERO, { yaw: 10 }).a, D("talk")), dof: { amount: 0.3 }, actors: [act("you", HERO, {}, { speech: talk("talk", 3.7, 5.8) })] },
  // 4 other side, wider: gesture on "big", then a hand in front of the face
  gesture: { ...S, cam: K.cam3.breathe(frame(HERO, { size: "ms", yaw: -24, side: 0.08 }), D("gesture")), dof: { amount: 0.2 }, actors: [act("you", HERO, {}, { speech: talk("gesture", 5.86, 7.6), acts: [{ do: "facepalm", t: 1.68, d: 1.2 }] })] },
  // 5 the cab drives past, camera tracks
  cab: { ...S, cam: trackFollow(K.lookAt3(V(-7.4, 0.78, 2.6), { yaw: 8, pitch: 4, dist: 5.6, fov: 38 }), cabA.path), items: [{ kind: "vehicle3", ...cabA }], actors: [driver(cabA), act("you", HERO, { expr: "dumbfounded", facing: -1 })] },
  // 6 inside the moving taxi: a full cabin, the street rolls past, one bump in the road
  inside: { set: "taxi_cabin3", light: K.LIGHT3.day_rich, setOpts: { speed: 5.4, bump: [BUMP] }, cast: BELTED, cam: withShake(K.cam3.push(CABIN.wide, { dur: D("inside") }), impactShake(BUMP, 0.035)),
    actors: [{ id: "salesman", mode: "stand", pull: 0.2, path: [{ t: 0, p: V(0) }, { t: BUMP, p: V(0), ease: "out" }, { t: BUMP + 0.12, p: V(0, 0.06), ease: "in" }, { t: BUMP + 0.27, p: V(0) }],
      keys: [{ t: 0, facing: 1, expr: "smug", arms: "wheel_side", stance: "drive", look: [0.5, 0] }, { t: BUMP, expr: "startled", tilt: -0.1, look: [0.3, -0.3], tr: 0.1 }, { t: 1.12, expr: "smug", tilt: 0.1, look: [-0.5, 0.1], tr: 0.25 }] }] },
  // 7 animal reaction with one story device
  dog: { ...S, cam: K.cam3.breathe(K.lookAt3(V(2.86, 0.68, 0.3), { yaw: -8, pitch: 5, dist: 2.75, fov: 34 }), D("dog")), dof: { amount: 0.2 }, actors: [],
    items: [{ kind: "animal3", type: "dog", at: V(3.0, 0, 0.3), keys: [{ t: 0, face: "suspicious", act: "idle", facing: 1 }, { t: 0.95, face: "shock", act: "jump" }] }], hud: [{ kind: "timer3", t0: 0, from: 3, rate: 2, label: "CAB LEAVES", x: 0.22, y: 0.2 }] },
  // 8 the street reacts, each person at another moment, slow push-in
  crowd: { ...S, cam: K.cam3.push(crowdCam, { dur: D("crowd") }), actors: [...CROWD.map(([id, p, key, expr]) => act(id, p, key, { acts: CROWD_ACTS[id].map((a) => ({ ...a, expr })) })), act("you", V(1.92, 0, 0.35), { expr: "sheepish" }, { acts: [{ do: "gulp", t: 1.0 }] })] },
};
export const SMOKE: Beat[] = (Object.keys(LEN) as (keyof typeof LEN)[]).map((id) => ({ ...SHOTS[id], id, from: at(id), dur: LEN[id] }) as Beat);
export const SMOKE_FRAMES = Object.values(LEN).reduce((a, b) => a + b, 0);
