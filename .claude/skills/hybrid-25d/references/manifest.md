# Beat manifest

```ts
type Beat = {
  id: string; from: number; dur: number;            // frames (30 fps)
  set: string;                                      // court | balcony | garage | school sets | kit 3 sets (K.SET_IDS3) | "insert"
  cam?: CamTrack; cam9?: CamTrack;                  // author only `cam` (16:9, 1920x1080); add `cam9` (9:16, 1080x1920) only when a Short is explicitly requested: leave it out when you copy the examples (below, templates/beat-template.json)
  actors?: ActorTrack[]; ball?: BallFlight; vfx?: VfxSpec[];
  captions?: { t0; t1; text }[]; badges?: { t; actor; name; role; color }[];
  insert?: { kind: "sneaker_macro" | "cross_section"; t0; t1 }[]; title?: { t; text; sub };
  cast?: Record<string, CastRef>;                    // optional: actor id -> who that is (see below)
  live?: number | false;                             // fluid videos: drift of a held camera (1 normal, 0.5 half, false = locked, for charts)
};
type CamKey = { pos: [x, y, z]; look: [x, y, z]; fov: number };
type Ease = "inout" | "linear" | "out" | "in";
type CamTrack = { a: CamKey; b: CamKey; ease?: Ease;   // a at t=0, b at the beat end; ease = first segment (default inout)
  keys?: { t: number; k: CamKey; ease?: Ease }[] };    // optional timed mid keys; ease = of the segment STARTING at that key
type ActorTrack = { id: string; mode?: "stand" | "walk" | "run" | "seated";   // id = family / role / extra_<seed> / cast key
  path: { t; p: [x, y, z]; ease?: "out" | "in" | "inout" }[]; // ease of the segment STARTING here (default linear; "out" = decelerate into the next key)
  keys: ActorKey[]; talk?: [t0, t1][]; jump?: { t; crouch; air; height };
  prop?: PropKind | "none"; ballRelease?: number; gloves?: boolean; calm?: boolean /* extras: sparse blinks */;
  dribble?: [t0, t1];   // ball bounces hand -> floor once per stride (prop "basketball")
  blinks?: number[];    // forced crisp 5 f blinks at these times (plus the natural ones)
  wrist?: [t0, t1];     // wrench/tool grip turns slowly (1.1 Hz ratchet, working hands)
  pour?: [t0, t1];      // watering can: gentle pouring wrist bob
  gait?: Gait3;         // kit 3: named walk / run while the path moves (mode "walk"), e.g. "sprint", "heavy", "sneak"
  acts?: Act[];         // kit 3: [{ do: "take" | "slip" | ..., t, d?, k?, dir?, keep?, expr?, arms? }] layered on the keys
  speech?: Speech3;     // kit 3: { words, mood?, stress?, energy?, mouth?, gestures? }; replaces talk; the words choose brows, nods and hands
  propRot?: number; propHand?: "near" | "far" };  // kit 3 props
type CastRef = string                                   // "son" | "chef" | "extra_7" ...
  | { role: string; override?: SpecOverride }          // preset + changes, e.g. { role: "chef", override: { facialHair: "none" } }
  | { extra: true; seed: number; opts?; override? }    // deterministic muted background person
  | CharacterSpec;                                     // full spec (rules/HYBRID-25D-V1.md §2)
type ActorKey = { t; expr?; arms?; view?; facing?: 1 | -1; look?: [x, y]; blush?; glow?; lid?; tilt?; tr?;
  ease?: "inout" | "out" | "in" | "linear" };  // transition shape of arms / look / tilt ("out" = raise, "in" = lower)
// look: x + = forward, y + = DOWN (y -1 = straight up). look + tilt glide over tr; tilt + = chin down
// expr: EXPR preset (smirk, calm, talk, happy, ..., v1.2: surprised_shy, proud, warm, beam, look_up; v1.3: amused; v1.4: warm_stache, amused_stache for mustached characters)
// arms: relaxed, fist, wave, point, hold_ball, gather, shoot_ball, water, wrench, wrench_up, basket, pocket, pockets, hip_rest, ...
// blush: 0.25 ticks -> 0.55 peach wash -> 1.0 coral flush into the ears
```
Keys are sticky: a field holds until a later key changes it. `tr` = transition seconds (default 6 frames; keep 4-8 frames
for poses, longer only for ramps such as blush). Times inside a beat are seconds from its start.

Kit 3 beat (TypeScript, the usual form):
```ts
{ id: "taxi", from: 0, dur: 54, ...K.place3("street3_night"), ...K.both((port) => K.cam3.carSide([0, -0.12, 2.6], { port })),
  items: [{ kind: "vehicle3", ...cab, night: true }, { kind: "fx3", fx: "skid_dust", path: cab.path, t0: 0, t1: 1.2 }],
  actors: [{ id: "you", mode: "stand", path: K.rideTrack(cab, 0), keys: [{ t: 0, facing: 1, expr: "panicked", arms: "wheel", stance: "drive" }] }],
  hud: [{ kind: "timer3", t0: 0.2, from: 9, label: "TIME LEFT" }] }
```

Worked beat (Mother on the balcony, see `engine/src/hybrid25d/showcase.ts` for all six):
```json
{ "id": "balcony", "from": 150, "dur": 180, "set": "balcony",
  "cam":  { "a": { "pos": [3.0, 4.6, 9.6], "look": [0.7, 4.3, 0.8], "fov": 34 }, "b": { "pos": [1.4, 4.7, 4.5], "look": [0.6, 4.58, 0.9], "fov": 31 } },
  "cam9": { "a": { "pos": [2.3, 4.5, 9.8], "look": [0.75, 4.35, 0.8], "fov": 40 }, "b": { "pos": [1.25, 4.55, 5.2], "look": [0.6, 4.45, 0.9], "fov": 46 } },
  "actors": [{ "id": "mother", "mode": "stand", "prop": "watering_can", "gloves": true, "path": [{ "t": 0, "p": [0.42, 3.45, 0.9] }],
    "blinks": [1.6, 2.95],
    "keys": [{ "t": 0, "view": "three_quarter", "facing": 1, "expr": "calm", "arms": "relaxed", "look": [0.4, 0.3] },
             { "t": 0.35, "arms": "water", "look": [0.6, 0.5], "tr": 0.3 }, { "t": 2.6, "arms": "relaxed", "tr": 0.25 },
             { "t": 3.05, "view": "front", "expr": "smirk", "look": [0, 0], "tr": 0.2 }, { "t": 3.9, "expr": "talk" }],
    "talk": [[3.9, 5.1]] }],
  "captions": [{ "t0": 3.9, "t1": 5.4, "text": "They grow if you talk to them." }] }
```

Cast example (beat-level; the same dictionary can go on the stage as `<Hybrid25DStage cast={...} />` for the whole video):
```json
{ "id": "kitchen", "from": 0, "dur": 150, "set": "court",
  "cast": { "chefA": { "role": "chef", "override": { "facialHair": "none" } }, "bg1": { "extra": true, "seed": 7 } },
  "actors": [
    { "id": "chefA", "mode": "stand", "prop": "pan_spatula", "path": [{ "t": 0, "p": [0, 0, 0] }],
      "keys": [{ "t": 0, "view": "three_quarter", "facing": 1, "expr": "smirk", "arms": "cook" }] },
    { "id": "bg1", "mode": "stand", "calm": true, "path": [{ "t": 0, "p": [2.4, 0, -1.2] }], "keys": [{ "t": 0, "expr": "calm" }] },
    { "id": "doctor", "mode": "stand", "prop": "clipboard", "path": [{ "t": 0, "p": [-2, 0, 0.4] }], "keys": [{ "t": 0, "arms": "clipboard" }] } ] }
```

Camera key example (court jump: tracking run, then a lower heroic angle on the jump):
```json
"cam": { "a": { "pos": [5.6, 1.25, 5.2], "look": [2.6, 1.0, 0.3], "fov": 40 }, "ease": "linear",
         "keys": [{ "t": 2.33, "k": { "pos": [-0.3, 1.25, 5.2], "look": [-3.3, 1.0, 0.3], "fov": 40 }, "ease": "inout" },
                  { "t": 2.95, "k": { "pos": [-1.3, 0.62, 4.4], "look": [-4.9, 1.8, -0.6], "fov": 48 }, "ease": "linear" }],
         "b": { "pos": [-1.45, 0.66, 4.7], "look": [-4.95, 1.8, -0.6], "fov": 48 } }
```
