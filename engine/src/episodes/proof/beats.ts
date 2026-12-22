// Proof film for feat/rich-bar-audio-motion: 13.6 s, 5 shots, 16:9. The same data runs on the engine before and after, so only movement and sound differ.
import type { Beat } from "../../hybrid25d/showcase";
import type { ActorKey, ActorTrack } from "../../hybrid25d/performance";
import { frame, trackFollow } from "../../hybrid25d/camera";
import * as K from "../../hybrid25d/kit3";
import WORDS from "../../../../02-videos/rich-bar-proof/words.json";
type V3 = [number, number, number];
const V = (x: number, y = 0, z = 0): V3 => [x, y, z];
const act = (id: string, p: V3, key: Partial<ActorKey> = {}, tr: Partial<ActorTrack> = {}): ActorTrack => ({ id, mode: "stand", path: [{ t: 0, p }], keys: [{ t: 0, facing: 1, expr: "calm", arms: "relaxed", ...key }], ...tr });
export const words = K.wordsOf(WORDS as never);
const S = K.place3("street3"), HERO = V(1.2);
const LEN = { walk: 108, look: 78, talk: 91, tell: 52, sunday: 79 }, ids = Object.keys(LEN) as (keyof typeof LEN)[];
const at = (id: keyof typeof LEN) => { let f = 0; for (const k of ids) { if (k === id) return f; f += LEN[k]; } return f; }, D = (id: keyof typeof LEN) => LEN[id] / 30;
const say = (id: keyof typeof LEN, from: number, to: number, mood: "neutral" | "scared" = "neutral", stress?: string[]) => K.castSpeech(words, [{ id: "you", from, to, mood, stress }], at(id) / 30).you;
export const WALK = [{ t: 0, p: V(-0.55) }, { t: 2.8, p: HERO }];
const passer = (from: number, to: number, d: number, id: string, z: number) => act(id, V(from, 0, z), { facing: to > from ? 1 : -1 }, { mode: "walk", gait: "stroll", calm: true, path: [{ t: 0, p: V(from, 0, z) }, { t: d, p: V(to, 0, z) }] });
const SHOTS: Record<keyof typeof LEN, Omit<Beat, "id" | "from" | "dur">> = {
  walk: { ...S, cam: trackFollow(frame(WALK[0].p, { size: "mls", yaw: 14, side: 0.2 }), WALK), actors: [passer(4.3, 2.5, 3.6, "nurse", -1.0), act("you", WALK[0].p, { expr: "calm" }, { mode: "walk", gait: "stroll", path: WALK, speech: say("walk", 0.3, 3.2) })] },
  look: { ...S, cam: K.cam3.breathe(frame(HERO, { size: "ms", yaw: 8, side: 0.05 }), D("look")), dof: { amount: 0.2 }, actors: [act("you", HERO, {}, { keys: [{ t: 0, facing: 1, expr: "calm", arms: "relaxed" }, { t: 0.55, look: [0.75, -0.1], expr: "suspicious" }, { t: 1.2, facing: -1, look: [0.5, 0] }, { t: 2.0, facing: 1, look: [0, 0], expr: "suspicious" }] })] },
  talk: { ...S, cam: K.cam3.face(HERO, { yaw: 8 }), dof: { amount: 0.3 }, actors: [act("you", HERO, { expr: "suspicious" }, { speech: say("talk", 6.2, 9.0, "neutral", ["today", "different"]) })] },
  tell: { ...S, cam: K.cam3.breathe(frame(HERO, { size: "ms", yaw: -20, side: 0.06 }), D("tell")), dof: { amount: 0.2 }, actors: [act("you", HERO, {}, { speech: say("tell", 9.2, 10.8, "scared", ["nobody"]) })] },
  sunday: { ...S, cam: K.cam3.breathe(frame(HERO, { size: "mls", yaw: 6, side: 0.08 }), D("sunday")), actors: [act("you", HERO, { view: "front", expr: "dumbfounded" }, { speech: { ...say("sunday", 10.9, 12.0), gestures: false }, keys: [{ t: 0, view: "front", facing: 1, expr: "dumbfounded", arms: "relaxed" }, { t: 0.95, arms: "shrug", expr: "sheepish", tr: 0.2 }, { t: 2.0, arms: "relaxed", tr: 0.3 }] })] },
};
export const PROOF: Beat[] = ids.map((id) => ({ ...SHOTS[id], id, from: at(id), dur: LEN[id] }) as Beat);
export const PROOF_FRAMES = Object.values(LEN).reduce((a, b) => a + b, 0);
