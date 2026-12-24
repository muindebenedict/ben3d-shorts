# Look and motion v2: audit (24 December 2026)

Branch `feat/look-motion-v2-preview`, cut from `051cc73` (tip of the forbidden-late work, 8 commits ahead of `origin/main` `a16e583`).
Everything new sits behind `lookV2` (default `false`). This file says what already existed, what was really missing, and what was left alone on purpose.

## 1. Already there: not built again

| Asked for | Already in the kit | Where |
|---|---|---|
| Eases out / in / inout / overshoot, damped springs | yes | `motion.ts`, `fluid3.ts` |
| Eyes lead, head follows, body last; overlap of parts | yes, 10 springs with their own delay (`FLUID`) | `fluid3.ts` |
| Blinks, glances, breath, weight on one leg, drift | yes (`blinks`, `glance`, `breath`, `balance`, `drift`) | `acting3.ts` |
| Hair and tails late behind the head | yes (`whip`) | `fluid3.ts` |
| Talking mouth | yes, word-timed from the voice, better than a cycle | `speech3.ts` |
| Shortest-arc camera turns, flights, seamless joins, motion smear | yes (`between`, `swift3.flight`, `flow3`, `SmearGL`) | `flow3.ts`, `flowfx3.tsx` |
| Feet that stay planted | yes for `stance` acts and gaits (91 moves measured, 0 slide) | `moves3.ts`, `h25-feet-check.mjs` |
| Light moods | 10 bands + 26 `LIGHT3` moods, `mixLight` | `lighting.ts`, `lighting3.ts` |
| Sun shadows | one 4096 map fitted to the shot, 4-tap | `runtime.tsx` |
| Contact blob, silhouette shadow on the ground | yes | `Puppet3D.tsx` |
| Painted brick, planks, asphalt, tiles with bump | yes, with mipmaps and anisotropy 8 | `sets/school/look.ts` |
| Crescent shading, warm / violet ink | yes: the channel look, not touched | `style.ts`, `rig2d.ts`, `style/puppet.ts` |
| CCTV grade, grade quad, vignette | yes | `post.tsx`, `Stage.tsx` |

## 2. Really missing: added

| Gap | Added in |
|---|---|
| Exact curves `snap`, `smoother`, `back`, default ease; `popAt`, `dartAt`, 2-frame blink, flash decay | `look2/motion2.ts` |
| A camera with a list of stops (creep, via, roll, ease per stop, `timing.txt`) | `look2/flight2.ts` |
| Pose-key timeline with a duration and a bounce per face part, 2-frame head delay, scream jitter, talk cycle without words | `look2/acting2.ts` |
| Directional cut-out edge, cool head rim, satin torso, hair cel shadow, bolder strokes when small, reaching-hand growth | `look2/card2.ts` + small hooks in `rig2d.ts` |
| Face on a flattened ellipsoid, morph rules between eye and mouth kinds | `look2/face2.ts` |
| Walk with feet fixed in the world and reprojected on the card; sun-stretched capsule shadow (built, then switched off: see section 5) | `look2/ground2.ts` |
| World shader: GGX, sky reflection, rim sheen, 8 lamps, fine detail that fades before 1 px, contact-hardening shadows, capped fog | `look2/world2.ts` |
| Depth ink, SSAO, bloom, ACES on the world only, shadow lift, supersampling | `look2/post2.tsx` |
| Paired world + face moods | `look2/presets2.ts` |

## 3. Constraints found

- **Two cascaded shadow maps: not built.** There is one directional light with one 4096 map (about 128 MB), drawn once per shot (`autoUpdate = false`) and fitted to the shot. A second cascade means a second 128 MB map and a second bake per cut, for shots that are 5 to 13 m wide. The soft shadow (14 + 26 taps) reads the one map. It is its own switch, because the renderer is a software rasteriser.
- **House rule "the world is never outlined"** (`SKILL.md`, `ref_style_guide.md`). Depth ink breaks it on purpose, so it is thin, only on far edges and has its own switch: `ink: 0`.
- **Characters are drawn after the world pass.** They are never in the depth buffer that ink and SSAO read, nor in the ACES step. So no mask is needed and no double halo can appear. The same goes for everything with `material.transparent`: glass, glints, light pools, exhaust, rain, fog planes, contact decals.
- `frameloop="never"` + `RenderOnce` last must stay. `ModelGLB` may not be used in a Hybrid25D stage, so the GLB car is checked in its own composition.
- `fluid` already moves everybody. The new timeline therefore runs only on an actor that has `act2` keys.
- Swift camera flights felt rushed to the owner in the last study. `flight2` is for calm multi-stop shots; `h25-camera-check` still judges it.
- `a4_lock_dead` (Episode 1) is known to differ by 3 pixels from run to run (`docs/FOLLOW-UPS.md`).

## 4. Vehicles, interiors and real assets (read only, nothing changed)

### Hybrid25D vehicles: `vehicles3.tsx` (22 types)
| Type | Seats | Extras |
|---|---|---|
| hatch, sedan, suv | 4 | clear windows + glint, lamps, tail lamps, exhaust |
| taxi | 4 | checker decal, roof sign |
| police | 4 | star and stripe decals, light bar (`siren`, `night` halo) |
| van | 2 | box picture |
| ambulance | 2 | cross decal, light bar |
| pickup | 3 | open bed |
| truck, dump | 2 | star decal (truck) |
| fire | 3 | light bar, ladder |
| bus / school_bus | 11 / 9 | dots, route and ad decals |
| metro | 7 | coach |
| scooter, moped, bicycle, kart, shopping_cart | 1 | kart number 3 |
| motorbike, boat | 2 | |
| food_cart | 0 | |

- **Glass:** `clearGlass()` in `sets/v3/cabin3.tsx:118` (Phong, opacity 0.09, transparent) + a white glint quad (0.17). Both `transparent`.
- **Seat anchors:** `seats` of each type (feet points, seat 0 = driver on the near side), `SEAT3` in `seat3.ts` (hands on the wheel, hips on the cushion), `SEAT_PULL` in the Stage. Not touched.
- **Night:** light-bar halo and head-lamp beam are additive transparent planes.

### Live interiors: `sets/v3/cabin3.tsx`
`taxi_cabin3`, `family_cabin3`, `beater_cabin3`, `rideshare_cabin3`. Dashboards from `KITS3` (`taxi`, `family`, `beater`, `rideshare`, `police`, `work`, `plain`): dials, meter, screen (`map`, `media`, `phone`, `terminal`), cup, charm, handset, child seat. Four seats, belts, steering wheel (`steer`).

### Older and other vehicles
- `sets/school/vehicles.ts`: `sedan`, `moped`, `wheel` (parked in SchoolStreet and Garage).
- `ride3.tsx`: riding sofa, piano, loose door, shoes, taxi roof sign, jam pieces. `trip3.tsx`: train coach (`TRAIN3`), platform doors, present, panel. `haul3.tsx`: fridge, alarm clock, toilet, kitchen chair.
- `style/vehicles.tsx` (Stick3D): `RaceCar`, `Sedan` / coupe, `TruckCab` = `Lorry`; anchors `sedanSeat`, `cabSeat`, `cabPerson`, `cabWheel`, `cabWheelRim`, `raceGrip`; `GlassPoly`, `Gauge`. Stick3D never runs the new code.

### Files in `assets/`
| File | What | Used for |
|---|---|---|
| `models/fairheaven-lt80-sedan.glb` | 19 705 faces, CC-BY (Daniel Zhabotinsky) | check composition only, materials kept as they are |
| `models/wooden-crate-01.glb` | CC0 | same |
| `hdris/evening-road-01-puresky.hdr` | 1k, CC0. Measured: sun 9.3 degrees up, linear colour 1.00 / 0.65 / 0.27; sky `#81bcf3` at the top, `#dcf2f3` near the horizon | tuning of `golden` |
| `textures/asphalt-02/` | CC0. Measured: mean linear albedo 0.105 / 0.103 / 0.092, spread 23 %, roughness 0.77 | strength of the tarmac grain, roughness of roads |

## 5. Interpretations
- **Shadows stay those of the original look** (the user's decision, 24 Dec 2026, after seeing the capsule: "just dark dots"). With look v2 on, the ground shadow is the drawn silhouette of the figure, at the same place and in the same direction. A named mood keeps the sun direction of the shot and never makes a shadow darker (`sun: "mood"` asks for the sun of the mood). `"full"` does not switch soft shadows on. `card.ground: "capsule"` and `softShadows` exist only on request.
- **Cut-out edge:** the offset `(0.9 cos a, 0.44 + 0.56 sin a)` is used at its own length. Scaled to length 1 it would be as thick on top as below, which is the opposite of "biased downward".
- **Units:** the brief's head units are read as a head radius of 100, so `z <= 14` is 0.14 of the radius. `pxPerUnit` = height of a figure on a 1080-line picture / 425 px.
- **CastSheet** is a file (`hybrid25d/CastSheet.tsx`), not a composition; its sheets `H25CastTurnaround` and `H25CastLineup` are in the regression, and the figures inside a real scene are in `Look2Shots-cast`.
