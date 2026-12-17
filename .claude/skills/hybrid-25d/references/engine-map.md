# Hybrid25D engine map (`engine/src/hybrid25d/`)

| File | Role | Main API |
|---|---|---|
| `palette.ts` | colours (ink, skin, cast, props, world) | `INK`, `SON`, `MOTHER`, `FATHER`, `PROP`, `WORLD` |
| `metrics.ts` | canvas + world scale | `CANVAS_W/H` 768x1024, `FOOT_Y`, `FIG_PX`, `WORLD_FIG_H` 1.64 m, `View`, `viewK` |
| `motion.ts` | deterministic easing + physics | `easeInOutCubic`, `springStep`, `follow`, `blinkAt`, `gaitPhase`, `jumpState`, `arc2`, `F(frames)` |
| `face2d.ts` | faces | `FaceState`, `EXPR`, `face(...)`, `drawFace`, `drawHeadFx`, `skinFor` |
| `rig2d.ts` | 2D rig + IK + hands + props | `Pose2D`, `POSE_DEFAULT`, `ik2`, `tube`, `drawHand`, `drawProp`, `drawCharacter` |
| `cast.ts` | Son / Mother / Father definitions | `CAST`, `CastId`, `SON_CAST`, `MOTHER_CAST`, `FATHER_CAST` |
| `performance.ts` | manifest track -> pose | `ActorTrack`, `ActorKey`, `ArmPreset`, `resolveActor(track, t)` |
| `Puppet3D.tsx` | canvas puppet on one plane | `<Puppet3D cast pose p floor mode dpr tint />`, `poseKey`, `REDRAWS` |
| `runtime.tsx` | render-once + camera + light | `RenderOnce`, `ShotCamera`, `projectPoint`, `SkyDome`, `Daylight`, `Haze`, `SUN` |
| `sets/kit3d.ts` | painted textures + merged batches | `SetBatch`, `T`, `lam`, `paint`, `tree`, `building`, `bench`, `bicycle`, `lampPost`, `awning`, `planter`, `flowerBox` |
| `sets/Court.tsx` `Balcony.tsx` `Garage.tsx` | the three sets | `makeCourt/COURT`, `makeBalcony/BALCONY`, `makeGarage/GARAGE` |
| `sets/SetMeshes.tsx` | draws a batch | `<SetMeshes make mode id />` (module cache per id) |
| `inserts.tsx` | HTML/SVG layer | `MacroPropInsert`, `CrossSectionDiagram`, `CaptionBar`, `RoleBadge`, `TitleBadge`, `ImpactRing`, `DustPuffs`, `SpeedLines`, `Sparkles`, `Vignette` |
| `showcase.ts` | 30 s demo manifest | `Beat`, `SHOWCASE`, `SHOWCASE_FRAMES` |
| `Stage.tsx` | plays a manifest | `<Hybrid25DStage beats shadowMode cutoutMode dpr overlays />`, `ballAt` |
| `CastSheet.tsx` | 2D check sheets | comps `H25CastTurnaround`, `H25ExpressionSheet`, `H25HandSheet` |

Arm presets (`performance.ts`): relaxed, talk_open, talk_both, point, wave, hold_ball, shoot_ball, water, wrench, wrench_up, basket, hips.
Coordinates: world metres, y up, camera usually on +z looking toward -z. Arm hand targets are figure-height units relative to the shoulder.
