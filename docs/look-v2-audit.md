# Look and motion v2: audit (24 December 2026, results of 25 December 2026)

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
- **Characters are drawn after the world pass.** They are never in the depth buffer that ink and SSAO read, nor in the ACES step. So ink and SSAO need no mask and no double halo can appear. Only the glow has a small one (`figureMask` in `post2.tsx`), so that a lamp or window behind a head does not shine through the hair. The same goes for everything with `material.transparent`: glass, glints, light pools, exhaust, rain, fog planes, contact decals.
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
| `hdris/evening-road-01-puresky.hdr` | 1k, CC0. Measured: sun 9.3 degrees up, linear colour 1.00 / 0.65 / 0.27; sky `#81bcf3` at the top, `#dcf2f3` near the horizon | the evening pictures of the older cars |
| `textures/asphalt-02/` | CC0. Measured: mean linear albedo 0.105 / 0.103 / 0.092, spread 23 %, roughness 0.77 | strength of the tarmac grain, roughness of roads |

## 5. Interpretations
- **Shadows stay those of the original look** (the user's decision, 24 Dec 2026, after seeing the capsule: "just dark dots"). With look v2 on, the ground shadow is the drawn silhouette of the figure, at the same place and in the same direction. A named mood keeps the sun direction of the shot and never makes a shadow darker (`sun: "mood"` asks for the sun of the mood). `card.ground: "capsule"` exists only on request. Soft shadows belong to `"full"`, for thumbnails and single hero stills (the user, 25 Dec 2026).
- **The bright `golden` was rejected** (the user, 25 Dec 2026) in favour of the exposure and the detail of the original look. The brief's sun (`#ffb068 @ 9.46`) burned the pavement out. Same patch of tiles, 500 x 45 px: original look brightness 180, tile contrast 25.0, 0.1 % of the pixels at the limit; bright golden 207, 21.6, 55 %; look v2 in normal daylight 190, 25.3, 0.1 %. `golden` is now the light of the shot itself, slightly dimmed and with a faint warm tint, lower or equal in every colour channel (`warmer` in `presets2.ts`; `h25-look2-defaults.mjs` fails if it is ever brighter than the shot). Daylight stays the default choice: a shot without a `mood` keeps its own light.
- **Dark plastic in the car cabins:** in the original look the sun turns a patch of the dashboard and floor beige, because its highlight is spread very wide. Look v2 draws that highlight tighter, so the plastic keeps its own dark colour. The edge between light and shadow is the same.
- **Cut-out edge:** the offset `(0.9 cos a, 0.44 + 0.56 sin a)` is used at its own length. Scaled to length 1 it would be as thick on top as below, which is the opposite of "biased downward".
- **Units:** the brief's head units are read as a head radius of 100, so `z <= 14` is 0.14 of the radius. `pxPerUnit` = height of a figure on a 1080-line picture / 425 px.
- **CastSheet** is a file (`hybrid25d/CastSheet.tsx`), not a composition; its sheets `H25CastTurnaround` and `H25CastLineup` are in the regression, and the figures inside a real scene are in `Look2Shots-cast`.

## 6. Results (25 December 2026)

All from the workflow `look2-h25.yml`, run `r12` on the final code (commit `505b034`, [run 51676140689](https://github.com/muindebenedict/ben3d-shorts/actions/runs/51676140689)). Only the speed test is from run `r9b` (`6d7404f`): since then the light of `golden` and a few operations in the last full-screen step changed.

| Check | Result |
|---|---|
| `lookV2` off against `051cc73`, 70 stills | 70 of 70 pixel-identical. (In `r9b` `style_v8_2` differed once and then came out equal in 5 more renders: render noise) |
| Types, look v2 defaults | pass |
| Seat, feet, acting, layout, fluid, blanket, kit 3 smoke | pass |
| Camera moves (1 + 2), camera sample | pass |
| Episode 1 acts 1 to 5, forbidden-late acts 1 to 5 | pass. Acts 4 and 5 keep their 2 + 4 known, deliberate findings |
| Shadows through the 3 s clip, all 90 frames | pass. 16:9: shadows cover 33.1 to 35.7 % of the picture; 9:16: 22.1 to 24.0 % |
| Later frame of a film = the same frame drawn alone, 9 cases | pass, 0.000 % different in all 9 |
| Shadows lie where the original has them, 5 cases | pass, 0.001 to 0.044 % different (limit 0.1 %) |
| Frames 0, 1 and 2 of one tab: brightness, sun shadows, ground shadows of the figures, 8 cases | pass |
| The same tests on the commit that lost its shadows (`e88d8d9`) | they find the mistake, as they should |

Two mistakes these tests found:
- **Shadows vanished from the third frame of a tab on** (`e88d8d9`). The pass that finds the figures for the glow drew the real scene without its lights. It now has its own scene, the shadow map is locked, and every state is put back in `finally` (`stateOf`, `figureMask`).
- **Half-covered pixels were mixed with black** (up to `f5510d0`): the light crack between gutter and road became a dashed line, and edges against the open sky could turn dark. The last step now reads how much of a pixel is covered and leaves the rest see-through (`cover` in `OUT`); leaves are marked with alpha 0.9.

`golden`, same patch of tiles as in section 5: brightness 185, contrast 24.8, 0 % at the limit (original look 180, 25.0, 0 %).

## 7. Speed at 810x1440

Milliseconds per frame, median of 3 bursts of 24 frames, 4 vCPU GitHub runner, software renderer, two frames at a time. Compare only within a row: runners differ from job to job.

| Shot | off | everyday (`true`) | hero (`"full"`) |
|---|---|---|---|
| Taxi, day street | 2058 | 4652 (2.3x) | 14167 (6.9x) |
| Police car, night | 2026 | 6261 (3.1x) | 19918 (9.8x) |
| Hospital room | 626 | 1721 (2.7x) | 4224 (6.7x) |
| One figure, close | 1307 | 3451 (2.6x) | 12277 (9.4x) |

What each part costs (other runners, so other absolute numbers):

| Shot | off | everyday | everyday without `ssao` | everyday + `ssaa` | everyday + `softShadows` |
|---|---|---|---|---|---|
| Taxi, day street | 1789 | 3961 | 3696 | 7544 | 5560 |
| One figure, close | 777 | 2039 | 1840 | 4150 | 3124 |

- `ssao` is 7 to 10 % of the everyday frame: worth keeping on.
- `ssaa` about doubles the everyday frame. On the taxi shot 1.4 % of the pixels differ visibly (by more than 24 of 255) at full size and 0.12 % at phone width: not worth it in a film.
- `softShadows` adds 40 to 53 %, and the shadow edges become softer than in the original: hero stills only.

## 8. Recommended switches

| Use | Switch |
|---|---|
| Existing episodes, and every film until the user decides otherwise | nothing (`lookV2` is `false`) |
| Everyday Shorts and 16:9 films | `lookV2: true` |
| Thumbnail or single hero still | `lookV2: "full"`, or `{ ssaa: true }`, or `{ softShadows: true }` |
