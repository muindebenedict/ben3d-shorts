# Hybrid25D engine map (`engine/src/hybrid25d/`)

| File | Role | Main API |
|---|---|---|
| `palette.ts` | colours (ink, skin, cast, props, world) | `INK`, `SON`, `MOTHER`, `FATHER`, `PROP`, `WORLD` |
| `metrics.ts` | canvas + world scale | `CANVAS_W/H` 768x1024, `FOOT_Y`, `FIG_PX`, `WORLD_FIG_H` 1.64 m, `View`, `viewK` |
| `motion.ts` | deterministic easing + physics | `easeInOutCubic`, `springStep`, `follow`, `blinkAt`, `gaitPhase`, `jumpState`, `arc2`, `F(frames)` |
| `draw.ts` | shared 2D primitives + colour helpers | `ink`, `fillInk`, `band`, `tube`, `fillet`, `ik2`, `shade`, `tint`, `mute`, `mixHex` |
| `face2d.ts` | faces | `FaceState`, `EXPR`, `face(...)`, `drawFace`, `drawHeadFx`, `skinFor(blush, base)` |
| `rig2d.ts` | 2D rig: IK, rounded joints, hands, ears, draw order | `Pose2D`, `POSE_DEFAULT`, `CastDef`, `canvasOf`, `drawHand`, `headBackX`, `drawCharacter` |
| `spec.ts` | `CharacterSpec` type + the family as data | `CharacterSpec`, `Archetype`, `son`, `mother`, `father`, `FAMILY` |
| `build.ts` | spec -> CastDef compiler (memoized) | `buildCast(spec)`, `ARCHETYPES` |
| `roles.ts` | role presets, extras, cast refs | `ROLES`, `makeExtra(seed, opts)`, `CastRef`, `CastDict`, `specOf`, `castOf(id, dict)`, `applyOverride` |
| `parts/hair.ts` `hats.ts` `outfits.ts` `props.ts` `face.ts` | paper-doll parts | `HAIR`, `drawHairAccessories`, `HATS`, `HAT_COL`, `BASES`, `OVERLAYS`, `shoeFor`, `torsoPath`, `drawProp`, `drawBackpack`, `drawGlasses`, `drawFacialHair`, `drawEarrings` |
| `characters.ts` | character library (data only) | `castPresets`, `crowdPresets`, `TRAITS`, `makePerson(seed)`, `antiTwin`, `crowdRow`, `CROWD_POSES`, `foregroundWipe`, `seatDrop`, `EMO` |
| `parts/hair2.ts` `outfits2.ts` `face2.ts` | extra hair, hats, garments, glasses, beards, age lines, gag marks, back views | `HAIR2`, `HATS2`, `BASES2`, `OVERLAYS2`, `drawTorsoBackView`, `drawHairBackView`, `drawStateMark` |
| `items.tsx` `hud.tsx` | episode items + HUD devices | item `crowd` (`who` entries, `q`, `soft`, `haze`, `order`); HUD `callout` (dotted leader), `vectors` (dotted forces), `streaks` (`soft`), `bubble`, `burst`, `tether` |
| `CastLineup.tsx` `KitCheck.tsx` | check sheets | comps `H25CastLineup`, `H25KitCheck` |
| `cast.ts` | v1 compat names | `CAST`, `CastId` (= string), `SON_CAST`, `MOTHER_CAST`, `FATHER_CAST` |
| `performance.ts` | manifest track -> pose | `ActorTrack` (+ `calm`), `ActorKey`, `ArmPreset`, `ARMS_FRONT`, `resolveActor(track, t)` |
| `Puppet3D.tsx` | canvas puppet on one plane | `<Puppet3D def pose p floor mode dpr tint />`, `planeOf(def)`, `poseKey`, `REDRAWS` |
| `runtime.tsx` | render-once + camera + light | `RenderOnce`, `ShotCamera`, `CamTrack` + `camAt` (keyed camera, pure), `projectPoint`, `SkyDome`, `Daylight`, `Haze`, `SUN` |
| `ballmath.ts` | ball physics (pure) | `ballAt(flight, t)` -> `{ p, sq }`: parabola to the rim, floor bounce, 0.84 contact squash |
| `sets/kit3d.ts` | painted textures + merged batches | `SetBatch`, `T`, `lam`, `paint`, `tree`, `building`, `bench`, `bicycle`, `lampPost`, `awning`, `planter`, `flowerBox` |
| `sets/Court.tsx` `Balcony.tsx` `Garage.tsx` | the three sets | `makeCourt/COURT`, `makeBalcony/BALCONY`, `makeGarage/GARAGE` |
| `sets/SetMeshes.tsx` | draws a batch | `<SetMeshes make mode id />` (module cache per id) |
| `inserts.tsx` | HTML/SVG layer | `MacroPropInsert`, `CrossSectionDiagram`, `CaptionBar`, `RoleBadge`, `TitleBadge`, `ImpactRing`, `DustPuffs`, `SpeedLines`, `Sparkles`, `Vignette` |
| `showcase.ts` | 30 s demo manifest | `Beat`, `SHOWCASE`, `SHOWCASE_FRAMES` |
| `Stage.tsx` | plays a manifest | `<Hybrid25DStage beats shadowMode cutoutMode dpr overlays aa cast />`, `HoopNet` (rim + net shake), `BallSprite` (squash + ground shadow), re-exports `ballAt` |
| `CastSheet.tsx` | 2D check sheets | comps `H25CastTurnaround`, `H25ExpressionSheet`, `H25HandSheet`, `H25RoleLineup` |
| `bench.tsx` | crowd benchmark | comp `H25CrowdBench` (`extras` prop) |

Arm presets (`performance.ts`): relaxed, talk_open, talk_both, point, wave, hold_ball, shoot_ball, water, wrench, wrench_up, basket, hips,
hold_front (cup / book), tray, clipboard, pointer, cook (pan). Front view swaps in `ARMS_FRONT` (hands in toward the body).
Coordinates: world metres, y up, camera usually on +z looking toward -z. Arm hand targets are figure-height units relative to the shoulder.
