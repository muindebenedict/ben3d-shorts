# Hybrid25D v1: flat 2D cel cast inside a low-poly 3D world

A second, separate engine next to Stick3D V10. Use it for **flat 2D-on-3D family / slice-of-life stories**.
Stickman stories stay on Stick3D V10 (`Longform16x9`, `Short9x16`). The two engines share no runtime code:
Hybrid25D never calls `setStyleV9/V10`, never imports `puppet.ts`, `toon.tsx`, `set10.tsx` or `episode.tsx`,
so every Stick3D comp stays pixel-identical.

| | Stick3D V10 | Hybrid25D v1 |
|---|---|---|
| Characters | inked 3D stick puppets | flat 2D cel canvas puppets on one plane each |
| World | toon-inked 3D | un-outlined low-poly 3D (zero ink) |
| Comps | `Longform16x9`, `Short9x16` | `Hybrid25D16x9` (1920x1080), `Hybrid25D9x16` (1080x1920), both 30 fps |
| Code | `engine/src/style/` | `engine/src/hybrid25d/` |
| Skill | `CLAUDE.md` + `MASTER-PROMPT.md` + `rules/` | `.claude/skills/hybrid-25d/` + this file |

## 1. Look (hard rules)
- **Characters + hero props only** carry ink: midnight navy `#16223B` (`palette.INK`), rounded caps/joins, line width
  0.0066 x figure px. Fills are flat with **2-tone cel bands** (fold band = inset offset stroke, never a gradient).
- **The 3D world has zero ink**: Lambert, `flatShading` for low-poly foliage/props, painted canvas textures, aerial haze (fog), sky dome.
- Figures are **~2.7-3.0 heads tall**, heavy-lidded faces, no noses, no white backing cards / sticker borders.
- Never paste raster crops of reference images. Everything is procedural vector canvas drawing.
- Skin `#F8F7F4`; blush pushes the whole face toward `#E0525A` above 0.62 (`skinFor`).
- Costume lock: a character's hair, outfit and accessories come only from `cast.ts`. Never restyle per shot.

## 2. Cast (`engine/src/hybrid25d/cast.ts`, `palette.ts`, `metrics.ts`)
| | Son | Mother | Father |
|---|---|---|---|
| Height scale | 0.90 | 1.00 (1.64 m) | 1.06 |
| Hair | spiky `#1E2B3E` + slate band | bun `#6E4532`, coral clips `#D96B52`, peach ribbon | `#4A5057`, silver temples `#AEB3B8` |
| Face | teal iris glow `#38B2AC` | lashes, rosy cheeks, earrings | glasses `#1E242D`, mustache `#2A2E35`, forehead lines |
| Outfit | hoodie `#2E9389`/`#22746C`, drawstrings, kangaroo pocket; pants `#2B3647` with cuffs | quilted terracotta coat `#D4754B`, scarf `#EBB594`, trousers `#4B3942`, boots | jacket `#6D4E3B`, green collar `#3D5A45`, trousers `#524B42`, tool pouch, boots |
| Props | basketball; chunky white/navy/teal sneakers with a side dial that glows | gloves, watering can, basket | wrench |

Views: `front`, `three_quarter`, `side_profile` + mirror (`facing: -1`). Hands: `relaxed`, `open_talk`, `point`, `fist`,
`wave`, `grip_prop`. Limbs: analytic 2-bone IK (`rig2d.ik2`), bone lengths constant, reach clamped at 98.5 % (never stretched).
Ears in turned views are skin-shade ovals with the rim on the BACK edge (an ear must never read as a third eye).

## 3. Architecture (2D-on-3D)
```
manifest Beat[] (showcase.ts, JSON-friendly)
  -> performance.ts resolveActor(track, t)  => Pose2D + world position (pure, deterministic)
  -> Puppet3D: offscreen canvas 768x1024 logical px x dpr 1.5 -> CanvasTexture on ONE PlaneGeometry
     anchored at the feet (y = 0 = floor), Y-billboarded to the camera
  -> Stage.tsx: <ThreeCanvas frameloop="never"> + RenderOnce (one software render per Remotion frame)
  -> HTML/SVG overlays (captions, badges, VFX) projected with projectPoint (pure math, no WebGL)
```
- **Redraw only on change**: `poseKey` (JSON of the rounded pose) decides; holds cost zero canvas work and zero texture upload.
  `t` enters the key only while something on the canvas animates by itself (sparkle, pouring water, sneaker glow).
- **Cutout mode** (Puppet3D `mode`), measured at the balcony railing and the workbench, 3x zoom crops:
  `a2c` (alphaToCoverage) dithers the ink edge under SwiftShader; `alphaTest` (0.5) is clean but stair-stepped;
  **`blend` (transparent + depthTest + depthWrite off + renderOrder +10) is the smoothest and occludes correctly**
  behind the railing, flower boxes and bench (opaque set geometry writes depth first). Default = `blend`.
- **Ground contact**: soft blob + a silhouette shadow quad that reuses the character texture's alpha, thrown along the sun
  (`SUN = normalize(-0.55, 0.78, 0.3)`), sitting on the actor's `floor` (court slab +0.064, balcony 3.45).
- **Sets** (`sets/`): built once per tab into a `SetBatch` (merged per material + caster flag; module cache), painted canvas
  textures cached by key (anisotropy 8). All painted ground shadows are ONE decal mesh.
- **Shadows** (`shadowMode`): `decal` (default, painted decals, no shadow map) or `baked` (static 1024 `DirectionalLight`
  map, PCF, `autoUpdate=false`, re-baked once per shot via `shotId`). See §7 for cost.
- Forbidden in this engine: `ModelGLB`, CSS blur / DOF / bloom / `filter`, per-frame geometry rebuilds, raster reference crops.

## 4. Expression system (`face2d.ts`)
- Brows: `{ h, tilt, arch }` per brow (tilt + = worried inner end up, - = angry).
- Eyes: lid 0..1 (presets around 50 / 40 / 100 % closed), modes `half_lid`, `wide_glossy`, `happy_arc`, `closed_soft`, `skeptical_skew`.
- Mouths: `smirk`, `smile_closed`, `deadpan_dash`, `frown`, `talk_open_d`, `laugh_wide`, `shock_o`.
- FX: `blush` 0 -> 1 (cheek wash -> ticks -> whole-face red), `sweat` drop, `sparkle`, `shock` lines.
- Presets (`EXPR`): smirk, deadpan, calm, angry, worried, shock, excited, flustered, happy, content, skeptical, talk.

## 5. Motion rules @ 30 fps (`motion.ts`, `performance.ts`)
- Pose-to-pose: every key HOLDS (flat tangents) and switches in **4-8 frames** (`tr`, default 6 f) with easeInOutCubic.
- Blinks every 2.8-4.6 s, 4-5 frames (fast close, slower open); **eye-dart 4 frames before every turn**.
- Walk 24 f / stride, run 14 f / stride with a **14 deg forward lean**; hip drop + arm swing from the gait phase.
- Anticipation 3-8 f (jump crouch 6 f), squash 0.91 / stretch 1.07 (volume preserving, about the feet), spring settle.
- Gesture arms travel on bezier arcs (`arc2`), never straight lines; hair / scarf / ribbon follow-through = damped spring
  response to body travel (`follow`).
- Talk = syllable holds of 3-6 frames with varied openness and short closed gaps (no metronome flapping).
- Blush and sneaker glow are numeric keys that ramp over the key's `tr` (e.g. 0 -> 1 over 2 s).

## 6. Manifest (`showcase.ts`)
`Beat = { id, from, dur, set: court|balcony|garage|insert, cam, cam9, actors[], ball?, vfx[], captions[], badges[], insert[], title? }`.
Times inside a beat are seconds from the beat start. `cam` frames 16:9, `cam9` frames 9:16 (always author both: portrait
needs its own, tighter camera; never reuse the landscape camera). Actors: `{ id, mode: stand|walk|run|seated, path[], keys[], talk[], jump?, prop? }`.
A new video = a new `Beat[]` passed to `<Hybrid25DStage beats={...} />`; no engine edits.

## 7. Speed guardrails + CI
- `frameloop="never"` + `RenderOnce` (last child), `--gl=swangle`, JPEG frames, concurrency 2 locally.
- Target <= 260-280 ms/frame locally at 1080p (4 cores, swangle, concurrency 2). Measured (90 frames, family walk =
  worst case with 3 puppets redrawing every frame, best of 2 interleaved runs, includes startup):

| Run (frames 540-629, family walk) | 16:9 1920x1080 | 9:16 1080x1920 |
|---|---|---|
| Hybrid25D `decal` (default) | **329 ms** (~287 steady) | **306 ms** (~264 steady) |
| Hybrid25D `baked` 1024 shadow map | 527 ms | 486 ms |
| Stick3D V10 baseline (frames 400-489) | 325 ms (`Longform16x9`) | 347 ms (`Short9x16`) |
| Hybrid25D garage (held poses, 400-489) | 283 ms (~241 steady) | |
| Hybrid25D `aa: false` (draft) | ~15 % faster than `decal` | |

  "Steady" subtracts the measured ~3.8 s render startup (~42 ms/frame over 90 frames). Run-to-run noise on the 4-core box is
  about +-10 %. Decal wins: the baked map costs +60 % because every lit fragment does PCF lookups in software GL.
- What made it fast (keep these): per-shot texture density (Stage picks the puppet canvas dpr from the largest on-screen
  figure height over the shot, >= 1.5 texels per screen pixel, buckets 0.5-2, capped by `dpr`); **no mipmaps** on puppet
  textures (a per-frame mipmap rebuild was the biggest moving-puppet cost: walk 400 -> 341 ms); **sky dome drawn last**
  (renderOrder 100, depth-tested: no full-screen overdraw, -8 %); sets cached per tab; redraw only on `poseKey` change.
  Measured dead ends: a CPU-backed canvas (`willReadFrequently`) does not help; MSAA off is faster but stair-steps
  trees/shutters and makes the railing shimmer, so it stays a draft option.

- Inserts (`MacroPropInsert`, `CrossSectionDiagram`) unmount WebGL completely: those frames cost HTML only.
- CI: the existing `render-longform.yml` / `render-short.yml` chunked workflows render any comp id; do not trigger Actions
  renders for Hybrid25D without the owner's go-ahead. Never commit media (`*.mp4/*.wav/*.mp3`).

## 8. Checks before delivery
- Stills of every beat in BOTH comps (`npx remotion still <bundle> Hybrid25D16x9|Hybrid25D9x16 out.png --frame=N --gl=swangle`).
- 2D sheets: `H25CastTurnaround`, `H25ExpressionSheet` (`--props='{"cast":"mother"}'` etc.), `H25HandSheet`.
- Occlusion: Mother behind the railing / flower boxes, Father behind the workbench, ball through the rim.
- Legacy pixel check: `StyleV9` 0-2, `StyleV8` 0-2, `FigureHeroLegacy` 0-2, `MotionCheckV10` 45 identical to their baselines.
