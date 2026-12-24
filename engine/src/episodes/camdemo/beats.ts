// Camera sample at story pace (rules/HYBRID-25D-V3.md section 7b): half a minute of a real story with its recorded voice, to judge whether the camera feels calm while somebody is talking.
// People, sets and words are read from Act 1 of "In This CITY, It's FORBIDDEN to Be LATE" (0:44 to 1:17) and re-filmed here. The film's own files and shots are not touched.
//   three changes of scene = three fluid joins, each in the pause after a sentence · inside a scene plain cuts and a calm camera · short shots of one action became one longer shot
import type { Beat } from "../../hybrid25d/showcase";
import type { ActorTrack } from "../../hybrid25d/performance";
import type { CamKey } from "../../hybrid25d/runtime";
import type { SpeechWord } from "../../hybrid25d/speech3";
import * as K from "../../hybrid25d/kit3";
import { ACT1, words1 } from "../late/act1";
export { LATE_CAST } from "../late/cast";

/** every time inside a shot goes through f (0 stays 0: the first picture is held) */
const timed = <T,>(x: T, f: (t: number) => number, key = ""): T => (typeof x === "number" ? ((/^(t|t0|t1|tc)$/.test(key) || key === "times") && x > 0 ? f(x) : x) : Array.isArray(x) ? x.map((y) => timed(y, f, key === "blinks" || key === "times" ? "times" : "")) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, timed(v, f, k)])) : x) as T;
const later = <T,>(x: T, s: number) => timed(x, (t) => t + s), slower = <T,>(x: T, k: number) => timed(x, (t) => t * k);
const S = (id: string): Beat => ACT1.find((b) => b.id === `a1_${id}`)!, A = (b: Beat, id: string): ActorTrack => b.actors!.find((a) => a.id === id)!, item = (b: Beat, kind: string) => b.items!.find((x) => x.kind === kind)!;

const START = 44.4, END = 76.84, word = (w: string, near: number) => words1.filter((x) => x.w.toLowerCase().startsWith(w)).sort((a, b) => Math.abs(a.t0 - near) - Math.abs(b.t0 - near))[0].t0 - 0.06;
/** the three changes of scene lie in the pause after the sentence */
export const SCENES = { bus_stop: K.pause3(words1, 47.3), wedding: K.pause3(words1, 57.6), night: K.pause3(words1, 69.9) };
const CUTS = { bed: START, bus_stop: SCENES.bus_stop.cut, shampoo: 51.2, driver: 53.2, weekly: 56.1, wedding: SCENES.wedding.cut, haircut: word("with", 60.9), right_half: 64.33, okay: 66.77, night: SCENES.night.cut, lock: 73.5, still_locked: 75.38 };
type Id = keyof typeof CUTS; const IDS = Object.keys(CUTS) as Id[], at = (id: Id) => Math.round((CUTS[id] - START) * 30);
type Made = Omit<Beat, "id" | "from" | "dur">; const from = (id: string): CamKey => S(id).cam!.a;

const MAKE: Record<Id, (d: number) => Made> = {
  // 1. in bed, in the classroom: one shot instead of two
  bed: (d) => ({ ...later(S("window"), 46.18 - START), cam: K.live3.push(from("window"), { dur: d, set: "geo_class3" }) }),
  // 2. the bus stop: he is carried in while the bus comes, seen through the window, in one long shot
  bus_stop: (d) => { const a = S("across"), b = S("tub_down"), q = slower(a, d / (a.dur / 30)), bus = slower(b, (d * 0.9) / (b.dur / 30)); return { ...q, cam: K.live3.push(a.cam!.a, { dur: d }), items: [...q.items!, item(bus, "vehicle3")], actors: [...q.actors!, A(bus, "bus_driver")] }; },
  shampoo: (d) => ({ ...S("shampoo"), cam: K.live3.push(from("shampoo"), { dur: d, set: "bus_stop3" }) }),
  driver: (d) => ({ ...S("nod"), cam: K.live3.push(from("nod"), { dur: d, set: "bus_stop3", energy: "normal" }) }),
  weekly: (d) => { const b = slower(S("weekly"), 1.35), a = b.cam!.a, x = 0.38 * d; return { ...b, cam: { a, b: { ...a, pos: [a.pos[0] + x, a.pos[1], a.pos[2]], look: [a.look[0] + x, a.look[1], a.look[2]] }, ease: "in" } }; },
  // 3. the wedding
  wedding: () => { const b = S("groom"); return { ...b, actors: b.actors!.map((a) => (a.id === "cop_a" ? { ...a, path: a.path.map((k) => ({ ...k, p: [k.p[0] - 0.03, k.p[1], k.p[2]] as [number, number, number] })) } : a)) }; },
  haircut: (d) => { const a = S("half_cut"), b = later(S("left_half"), 62.28 - CUTS.haircut), g = A(a, "half_groom"); return { ...a, cam: K.live3.travel(a.cam!.a, S("left_half").cam!.a, { dur: d, t0: 0.1, t1: d - 0.3 }), items: [...a.items!, ...b.items!], actors: [{ ...g, keys: [g.keys[0], { t: 0.1, arms: "wide_open", tr: 0.25 }, { t: 0.9, arms: "relaxed", expr: "sheepish", tr: 0.2 }, { t: 62.28 - CUTS.haircut, expr: "proud", look: [-0.5, 0], tr: 0.25 }, { t: 63.2 - CUTS.haircut, expr: "smug", look: [-0.2, 0], tr: 0.2 }] }] }; },
  right_half: (d) => ({ ...S("right_half"), cam: K.live3.push(from("right_half"), { dur: d, set: "wedding3" }) }),
  okay: (d) => { const s = 68.7 - 66.77, p = later(S("photo"), s), br = A(p, "bride"), ok = A(S("okay"), "bride"); return { ...p, hud: [], cam: K.live3.push(from("photo"), { dur: d, set: "wedding3" }),
    actors: p.actors!.map((a) => (a !== br ? a : { ...br, speech: { ...br.speech!, words: [...ok.speech!.words, ...br.speech!.words] }, keys: [{ t: 0, facing: -1, expr: "deadpan", arms: "hold_front_one", look: [0.4, 0] }, { t: 1.2, expr: "idea", look: [0, 0], tr: 0.18 }, { t: 1.7, expr: "determined", arms: "hold_point", tr: 0.25 }, { t: s + 0.95, arms: "hug_front", expr: "beam", tr: 0.25 }] })) }; },
  // 4. at night, in the house
  night: (d) => { const a = S("tiptoe"); return { ...slower(a, d / (a.dur / 30)), cam: K.live3.drift(from("tiptoe"), { dur: d, dir: -1, set: "home_hall3" }) }; },
  lock: (d) => ({ ...S("lock"), cam: K.live3.push(from("lock"), { dur: d, set: "home_hall3" }) }),
  still_locked: (d) => ({ ...S("still_locked"), cam: K.live3.push(from("still_locked"), { dur: d, set: "home_hall3" }) }) };

export const STORY_FRAMES = Math.round((END - START) * 30);
const SHOTS: Beat[] = IDS.map((id, i) => { const from = at(id), dur = (i + 1 < IDS.length ? at(IDS[i + 1]) : STORY_FRAMES) - from, { transition: _t, cam9: _c, sfx: _s, ...m } = MAKE[id](dur / 30) as Beat; return { ...m, id, from, dur }; });
/** he looks out to the left, the camera goes left · the bus drives off to the right, the camera goes with it · day turns into night */
export const STORY: Beat[] = K.flow3(SHOTS, { bus_stop: { by: "glide", dir: "left" }, wedding: { by: "glide", dir: "right" }, night: { by: "melt" } });
/** the voice, in sample time (h25-camera-check --say WORDS) */
export const WORDS: SpeechWord[] = words1.filter((w) => w.t0 >= START - 0.02 && w.t0 < END).map((w) => ({ ...w, t0: w.t0 - START, t1: w.t1 - START }));
