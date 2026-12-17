# Beat manifest

```ts
type Beat = {
  id: string; from: number; dur: number;            // frames (30 fps)
  set: "court" | "balcony" | "garage" | "insert";
  cam?: { a: CamKey; b: CamKey }; cam9?: { a: CamKey; b: CamKey }; // CamKey = { pos, look, fov }; eased a -> b over the beat
  actors?: ActorTrack[]; ball?: BallFlight; vfx?: VfxSpec[];
  captions?: { t0; t1; text }[]; badges?: { t; actor; name; role; color }[];
  insert?: { kind: "sneaker_macro" | "cross_section"; t0; t1 }[]; title?: { t; text; sub };
};
type ActorTrack = { id: "son" | "mother" | "father"; mode?: "stand" | "walk" | "run" | "seated";
  path: { t; p: [x, y, z] }[]; keys: ActorKey[]; talk?: [t0, t1][]; jump?: { t; crouch; air; height };
  prop?: "basketball" | "watering_can" | "wrench" | "basket"; ballRelease?: number; gloves?: boolean };
type ActorKey = { t; expr?; arms?; view?; facing?: 1 | -1; look?: [x, y]; blush?; glow?; lid?; tilt?; tr? };
```
Keys are sticky: a field holds until a later key changes it. `tr` = transition seconds (default 6 frames; keep 4-8 frames
for poses, longer only for ramps such as blush). Times inside a beat are seconds from its start.

Worked beat (Mother on the balcony, see `engine/src/hybrid25d/showcase.ts` for all six):
```json
{ "id": "balcony", "from": 150, "dur": 180, "set": "balcony",
  "cam":  { "a": { "pos": [2.6, 3.1, 9.6], "look": [0.3, 4.4, 0.8], "fov": 34 }, "b": { "pos": [1.1, 4.75, 3.9], "look": [0.35, 4.72, 0.9], "fov": 30 } },
  "cam9": { "a": { "pos": [2.0, 3.2, 9.8], "look": [0.35, 4.45, 0.8], "fov": 38 }, "b": { "pos": [0.95, 4.65, 4.6], "look": [0.35, 4.55, 0.9], "fov": 44 } },
  "actors": [{ "id": "mother", "mode": "stand", "prop": "watering_can", "gloves": true, "path": [{ "t": 0, "p": [0.3, 3.45, 0.9] }],
    "keys": [{ "t": 0, "view": "three_quarter", "facing": 1, "expr": "content" }, { "t": 0.5, "arms": "water", "tr": 0.25 },
             { "t": 3.25, "view": "front", "expr": "smirk", "tr": 0.2 }],
    "talk": [[3.9, 5.1]] }],
  "captions": [{ "t0": 3.9, "t1": 5.4, "text": "They grow if you talk to them." }] }
```
