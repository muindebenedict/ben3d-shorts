# Hybrid25D v1 (v1.5): flat 2D cel cast inside a low-poly 3D world

> New videos: read `rules/HYBRID-25D-V3.md` (kit 3) first. This file stays the reference for look, ink, architecture and speed.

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
- Skin `#F8F7F4` (`colors.face` per spec). Blush has **3 readable stages** (v1.2): `0.25` = hatch ticks only, `0.55` =
  soft peach cheek wash, `1.0` = coral `#EC6A75` flush (radial cheek gradient + light forehead wash, clipped to the head,
  repainted over the eyelids) that **blends into the ears** (`earSkin` warms first). The skin mix stays light (`skinFor`
  `t*0.24`) so the face never turns flat pink; eyes, brows and mouth stay crisp ink on top.
- Light (v1.2): brighter sky `#82C3EE -> #C9E7F7 -> #FFF1D6`, warm sun `#FFD597` at 2.3, hemisphere `#DCEBF2 / #C9A57A`
  at 1.2. Contact shadows are darker, crisper painted decals (`#2C1E14`, opacity 0.46, blob stops 0.9 / 0.72 / 0.3 / 0,
  silhouette `smoothstep(0.25, 0.6)`); never baked shadow maps for delivery.
- Costume lock: a character's hair, outfit and accessories come only from its `CharacterSpec` (`spec.ts` / `roles.ts` /
  the manifest `cast` dictionary). Never restyle per shot: one spec per actor id for the whole video.

## 2. Cast: data-driven paper-doll (`spec.ts`, `build.ts`, `parts/`, `roles.ts`)
Every character is a JSON-serializable `CharacterSpec`; `buildCast(spec)` compiles it (memoized by spec JSON) into the
`CastDef` the rig draws. The family is data too (`spec.ts`: `son`, `mother`, `father`; `cast.ts` keeps the v1 names).

```ts
type CharacterSpec = { id; name?; archetype: "kid" | "teen" | "adult" | "broad" | "elder"; heightScale?; widthScale?;
  colors: { face?, iris?, irisGlow?, hair, hairAccent?, primary, secondary, pants, shoes, accent, hat?, tones? };
  hair: HairStyle; hairAccessory?: "ribbon" | "clips" | "headband" | [...]; hat?: HatKind;
  outfit: { base: OutfitBase; overlays?: OutfitOverlay[] }; shoes?: "sneaker" | "sneaker_dial" | "flat" | "boot" | "loafer";
  faceDetails?: { lashes?, glasses?: "round" | "rect", facialHair?: "mustache_curved" | "stubble" | "beard_short",
                  marks?: ("freckles" | "cheek_blush" | "forehead_lines" | "crow_feet")[], earrings? };
  defaultProp?: PropKind };
```
- **Archetypes** (`build.ts ARCHETYPES`): proportions, face layout, head shape, torso fit. `teen` = Son (0.90), `adult` =
  Mother (1.00 = 1.64 m), `broad` = Father (1.06), `kid` (0.74, 2.5 heads), `elder` (0.96, small stoop, lower lids).
  `heightScale` / `widthScale` vary a build without new proportions.
- **Colours**: `primary` = main garment, `secondary` = collar / scarf / vest / apron, `accent` = buttons, ribbon, tie,
  clips; folds and highlights are derived (`shade` / `tint`). `tones` pins exact named colours (the family uses it so
  its locked hexes never drift: `primaryFold`, `brow`, `ribbon`, `glasses`, `pouch`, ...).
- **Parts** (all views + mirror, rounded ink, no sawtooth):

| Part | File | Options |
|---|---|---|
| Hair | `parts/hair.ts` | messy_swept (Son), bun_ribbon (Mother), short_part (Father), bob, ponytail, curly_round, bald_sides, side_sweep |
| Hair accessory | `parts/hair.ts` | ribbon, clips, headband (anchored per style: `tie()` / `clips()`) |
| Hat | `parts/hats.ts` | chef_toque, cap_visor, beanie, hard_hat, headset |
| Outfit base | `parts/outfits.ts` | hoodie, chore_jacket, quilted_coat, shirt_collared, tee (short sleeves), sweater, simple_dress |
| Outfit overlay | `parts/outfits.ts` | chef_coat, apron, cardigan_vest, lab_coat, tie_lanyard, scarf, tool_pouch |
| Shoes | `parts/outfits.ts` | sneaker, sneaker_dial (Son, glows), flat, boot, loafer |
| Face details | `parts/face.ts` + `face2d.ts` | glasses round/rect (thin frame, wide lens), mustache_curved, stubble, beard_short, earrings, lashes, marks |
| Props | `parts/props.ts` | basketball, watering_can, wrench, basket, pan_spatula, clipboard, book_notebook, pointer, tray, coffee_cup, backpack (worn) |

- **Roles** (`roles.ts ROLES`): chef, teacher, student, friend_a, friend_b, doctor, driver, shopkeeper, barista, elder.
- **Extras**: `makeExtra(seed, opts?)` = deterministic background person (archetype, hair, outfit, glasses, facial hair,
  height/width jitter) in a muted, desaturated palette so the hero cast always reads first. Id form `extra_<seed>`.
- **Family**: Son = teen, messy_swept `#1E2B3E` + slate band, teal iris glow, hoodie `#2E9389`, sneaker_dial, basketball.
  Mother = adult, bun_ribbon + coral clips + peach ribbon, lashes, rosy cheeks, earrings, quilted coat `#D4754B` + scarf, flats.
  Father = broad, short_part with silver temples, rect glasses, curved mustache, forehead lines, chore jacket `#6D4E3B`
  + green collar + tool pouch, boots, wrench.

### Character library (`style="v2"` videos)
- `characters.ts` holds the locked named cast (`castPresets`) and the reusable crowd (`crowdPresets`). A named look only changes when the
  owner asks. Extra hair, hats, garments, glasses, beards and age lines live in `parts/*2.ts`; they are never added to the v1 pools
  (`HAIR_STYLES`, `HAT_KINDS`, `OUTFIT_BASES`), so `makeExtra` and the baseline sheets keep their pixels.
- Two people next to each other never share head shape and main colour: place groups with `crowdRow` / `antiTwin`.
- Nobody in a crowd wears the hero's colour. Style and camera rules: `docs/ref_style_guide.md`.

### Rig (v1.1 polish, applies to every spec)
Views: `front`, `three_quarter`, `side_profile` + mirror (`facing: -1`). Limbs: analytic 2-bone IK (`draw.ik2`), constant
bone lengths, reach clamped at 98.5 %. **Joints are rounded fillets** (`draw.fillet`): straight bones with a smooth sleeve /
trouser bend, never a sharp box-pipe corner. **Front-view legs stay straight** (forward foot travel is depth, so feet stay
under the hips; only a deep crouch opens the knees). Hanging `relaxed` arms are auto-straightened to 96.5 % reach for every
build (no flared elbows); front-view work presets (`wrench`, `water`, `cook`, `clipboard`, `hold_front`) bring the hands
in toward the body (`ARMS_FRONT`). Hands: `relaxed` = tapered palm, fingers together + crease; `fist` / `grip_prop` =
rounded mass with three curled finger grooves + thumb wrap; `point`, `open_talk`, `wave`. **Turned ears sit ON the back
contour** of the head (`headBackX`), drawn behind the head fill so only the outer half shows, inner helix C on it; glasses
temples, earrings and headset cups use the same ear anchor. Canvas rows grow (+64 px steps) only when a hat or the shock-ring
needs headroom (`CastDef.canvasH/footY`); the plane keeps the same px-to-metre scale, so heights stay consistent.

### Cast in a manifest (JSON)
Actor ids resolve: beat `cast` > stage `cast` prop > family / role presets > `extra_<seed>`.
```json
{ "cast": { "chefA": { "role": "chef", "override": { "facialHair": "none", "colors": { "secondary": "#3F6FA8" } } },
            "kid2":  { "role": "student", "override": { "hair": "curly_round", "defaultProp": "none" } },
            "bg1":   { "extra": true, "seed": 7 },
            "nana":  { "id": "nana", "archetype": "elder", "hair": "bob", "colors": { "hair": "#D9D6D0", "primary": "#9C7FA8",
                       "secondary": "#E8E2D6", "pants": "#4A4F5C", "shoes": "#3A3430", "accent": "#C46A4A" },
                       "outfit": { "base": "sweater", "overlays": ["scarf"] }, "faceDetails": { "glasses": "round" } } },
  "actors": [{ "id": "chefA", "mode": "stand", "prop": "pan_spatula", "path": [{ "t": 0, "p": [0, 0, 0] }], "keys": [{ "t": 0, "arms": "cook" }] },
             { "id": "bg1", "mode": "stand", "calm": true, "path": [{ "t": 0, "p": [2, 0, -1] }], "keys": [{ "t": 0, "expr": "calm" }] }] }
```
Override shorthand: `lashes`, `glasses`, `facialHair`, `marks`, `earrings` go into `faceDetails`; `colors` / `outfit` merge
(arrays replace). Extras: give them `calm: true` (sparse blinks, no eye-darts = fewer redraws) and held poses.

### Adding a part (hat, uniform, hair, prop)
- **Hat**: `parts/hats.ts` -> add the name to `HatKind`, write a `HatPart { front(h, col, trim), back?, top }` in head-local px
  (origin head centre, +x = facing side, `a`/`b` half width/height, `k` turn, `h.ear` anchor), set `top` (headroom in b units),
  add a default `[colour, trim]` in `HAT_COL`. Check it in `H25RoleLineup` front + three-quarter.
- **Uniform**: `parts/outfits.ts` -> an `Overlay { torso?, front?, sleeve?, hem?, coversFront? }` (torso pass = over the
  base garment, front pass = after collars; `sleeve` overrides the arm colour; `hem` lowers the whole outfit hem), add it
  to `OutfitOverlay` + `OVERLAYS`. Use `torsoPath` / `garment()` so the cel fold band and ink match.
- **Hair**: `parts/hair.ts` -> `HairPart { back?, front, tie?, clips?, top }`, rounded beziers only.
- **Prop**: `parts/props.ts` -> `PropKind` + a branch in `drawProp` (`pre` behind the hand / `post` in front); add an arm
  preset in `performance.ts` if it needs a new hold. Then list it in the table above.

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
- FX: `blush` 0 -> 1 (ticks -> cheek wash -> whole-face coral-rose), `sweat` drop, `sparkle`, `shock` lines (ring at
  1.5 x head radius: a clear gap off the tallest hair).
- `flustered` = embarrassed, not shocked: light blush hatch ticks (preset blush 0.3), worried inner brows raised, small sweat
  drop, glance aside. A preset blush is a floor; keyed `blush` ramps go above it.
- Presets (`EXPR`): smirk, deadpan, calm, angry, worried, shock, excited, flustered, happy, content, skeptical, talk,
  and v1.2 `surprised_shy` (wide eyes, raised brows, small o, for the beat before a blush), `proud` (soft smile + sparkle
  0.6), `warm` (relaxed half-smile, for a calm parent: never `angry` for approval), `beam` (big open smile), `look_up`
  (eyes + brows raised to track a ball / sky).
- Talk mouth = 4 visemes picked from the syllable openness: closed, flat "ee" (< 0.55), D with tongue, soft round "oh"
  (> 0.86, a small relaxed D with tongue: never the dark `shock_o` oval).
- **Lip-sync drives the mouth only** (v1.3): while `talk` is on, brows are held level (h <= 0.025, |tilt| <= 0.08), lids
  stay relaxed (>= 0.4), `wide_glossy` eyes and shock lines are suppressed. A vowel never reads as a startled face.
- `amused` (v1.3) = warm deadpan: one brow up, dry smirk. `warm` now lifts + arches the brows (a heavy flat brow over
  glasses reads as a scowl); use `warm` / `amused` for a calm parent, never `deadpan` / `angry` for approval.

## 5. Motion rules @ 30 fps (`motion.ts`, `performance.ts`)
- Pose-to-pose: every key HOLDS (flat tangents) and switches in **4-8 frames** (`tr`, default 6 f) with easeInOutCubic.
- Blinks every 2.8-4.6 s, 4-5 frames (fast close, slower open); **eye-dart 4 frames before every turn**.
- Walk 24 f / stride, run 14 f / stride with a **14 deg forward lean**; hip drop + arm swing from the gait phase.
- Anticipation 3-8 f (jump crouch 6 f), squash 0.91 / stretch 1.07 (volume preserving, about the feet), spring settle.
- Gesture arms travel on bezier arcs (`arc2`), never straight lines; hair / scarf / ribbon follow-through = damped spring
  response to body travel (`follow`).
- Talk = syllable holds of 3-6 frames with varied openness and short closed gaps (no metronome flapping).
- Blush and sneaker glow are numeric keys that ramp over the key's `tr` (e.g. 0 -> 1 over 2 s). Stage a blush as
  `surprised_shy` -> `smirk` + blush 0.25 -> 0.55 -> 1.0, about 0.35 s apart.

### v1.5 fixes
- **Open mouths**: the ink stroke always re-traces the mouth contour; the tongue is a fill clipped inside it. (Before, the
  tongue ellipse was the current path when the stroke ran, so every open / talking / laughing mouth had a stray outlined
  oval hanging over the lower lip onto the chin.)
- **Basketball size**: `metrics.BALL_R` = 0.072 x 1.45 of figure height (2D held / dribbled / carried ball) and
  `metrics.BALL_R3` = 0.135 x 1.45 (3D shot sprite, visible radius 0.171 m vs rim inner radius 0.218 m). Hand offsets scale
  with the radius; seams are drawn a little heavier; `ball.from` sits in front of the shooter's plane (z + 0.15) so the
  release frame never hides behind the head; ball floor contact y = 0.172. Darker floor shadow, scaled with the ball.
- **Upward looks**: a negative `look[1]` lifts the low-set iris 2.5x more, so eyes on a ball in the air read at phone size.
- **Speed lines** only while the runner is really fast (court 1.5-2.2 s), eased in / out.
- `hold_ball`: bigger ball hugged at the chest, free hand tucked under it (two-hand carry, no straight arm).
  `warm_stache`: deeper, lower smile arc and relaxed brows; Father keeps it for the whole walk and the finale.

### v1.4 fixes (engine-level, every future episode)
- **Front-view elbows always bend OUTWARD** (`rig2d armPts`): the IK bias is outward-dominant for every front-view arm, so
  arms reaching onto a bench / table read `<  >` (elbows out, forearms angling in), never `>  <` pinched against the ribs.
  `ArmPose.elbowDown` = forearm reaching forward toward the camera: bones are foreshortened to 0.8 so the elbow sits a
  little out and down. Put front-view bench hand targets slightly INWARD of the shoulder (negative x in front coords).
- **Seated front view**: shoulder anchors sit 0.026 H below the shoulder line and 0.008 H narrower, so sleeve caps never
  hunch toward the chin.
- **Tool grip**: a `grip_prop` wrench is drawn BEFORE the hand, so the fist wraps the shaft. The open jaw is cut as a real
  U slot (no pale filler dot); aim it at the part (front `rot` 0.06 +- 0.17 rock) and keep the free hand resting beside it.
- **Ball carry** (`hold_ball`): ball hugged at the chest in the bent near arm (`ArmPose.cradle` = ball drawn behind the
  forearm), the free arm hangs and counter-swings. Never a rigid arm jutting forward.
- **Dribble -> gather**: a keyed hold while still running wins over the run fists; the dribble hand stays on top of the
  ball and draws it up into the hold (`PropState.catchU`). A raised shot hands the ball to the forward hand
  (`PropState.toFar`) so it is released above / outside the face, never over an eye.
- **Per-build ankle height** (`ResolveOpts.ank = shoeH * 0.62`): chunky sneakers (teen / kid) land on the same straight
  heel-contact leg as the adults.
- **Mustache smiles**: `warm_stache` / `amused_stache` drop the closed smile / smirk (`FaceState.smileDy`), deepen and
  widen it (`smileDeep`) and lift the brows, so it reads under facial hair at phone size. Use them for mustached characters.
- **Cutaway dial**: its clear space is constant (not scaled by the explode), so it never touches the LED bar mid-fade.
- Darker ball contact shadow core (`rgba(16,10,6)`).

### v1.3 motion (12 principles pass)
- **Straight leg at heel contact**: profile / 3-4 legs whose hip-to-ankle reach is >= ~95 % are drawn straight
  (`rig2d legPts`); the knee bends only where the hip really drops (down position, crouch, landing). No permanent squat
  from the 98.5 % IK clamp.
- **Hip bob per step** (`motion.ts BOB`, `cyc`): walk contact -0.016 -> down -0.04 (lowest) -> passing -0.012 -> up 0
  (highest) = 4 % of figure height; run has its own curve + flight lift. The bob is clamped so every stance foot still
  reaches the ground; a late-stance foot that cannot reach peels off (heel up, toe planted) instead of floating.
- **Stride locked to travel** (`performance.ts gaitPh`): phase is integrated from the path speed; cadence = 24 f / 14 f
  until the stride hits its cap, then cadence rises, so `worldSpeed = 2 * strideLength / strideDuration * duty` and stance
  feet never skate. Keep run paths at a constant speed and end them with an `"out"` segment into the next action.
- **Stop settle**: when a path ends, feet slide under the hips and the hip rises over 0.3 s; a jump crouch grows out of that
  pose (no pop).
- **Arms**: free arms counter-swing opposite their own leg (walk amplitude 0.085, soft elbow on the forward swing via
  `ArmPose.soft`); prop / rest arms keep their pose with a gentle sympathetic sway. `hip_rest` = relaxed hand at the hip
  side, clear of belt and tool pouch. `ArmPose.elbowDown` = front-view forearm resting forward on a bench / table.
- **Follow-through** (`motion.ts settle`): hair tufts, bun ribbon, scarf tail and hoodie drawstrings (all driven by
  `pose.follow`) swing on stops and landings with 1-2 damped bounces, plus a small bob jiggle while walking.
- **Dribble sync** (`rig2d drawArm`): ball height `1-(1-|2dr-1|)^2` (fast at the floor, slow in the hand); the pushing hand
  rides the ball through the contact zone (top 40 % of the bounce) and lifts while the ball is away; 0.82 floor squash.
- **Eased gaze / tilt / arm keys**: `look` and `tilt` glide over the key's `tr`; `ActorKey.ease` ("out" raise, "in" lower)
  shapes arm transitions. `pour: [t0, t1]` = gentle pouring wrist bob; `wrist` turns at 1.1 Hz (slow ratchet).
- **Wave**: the forearm sweeps (2.2 Hz) and the wrist lags it by 2 frames; fades in with the raise (never a frozen hand).
- **Ball**: floor contact = stretch 1.05 in, 0.82 squash on the contact frame, 1.07 rebound, then round; `HoopNet` gets a
  punch-down stretch + a quick 8 Hz sway on the swish.
- **Overlays**: `RoleBadge` exits by opacity only (no shrink); `TitleBadge` drops in on a damped spring (1.08 -> 0.97 -> 1)
  with a rotation settle; the cutaway's LED ring pulses as a soft radial glow BEHIND the bar (no stray hollow ring).
- **Contact shadows**: blob core `rgba(30,19,11,.95)` to 45 %, silhouette opacity 0.54 with a sharper alpha step
  (`smoothstep(0.32, 0.52)`), darker ball shadow core: feet and ball stay anchored on the sunlit court.

### v1.2 motion (planted feet, physics, acting)
- **Planted-foot gait**: stride amplitude comes from the real ground speed projected on the billboard
  (`A = v * duty * T / 2 / legH * |dot(vel, right)|`), duty walk 0.6 / run 0.38. Stance feet slide back linearly at
  ground speed (no skating), swing feet travel on a cosine; hip drop is derived from the leg reach (hip bob), run adds a
  flight-phase lift. Arms counter-swing to the OPPOSITE leg (near arm with the far leg); run = fists, walk = relaxed.
- Path keys take `ease` for the segment that starts at them (`"out"` decelerates into the next key, e.g. a run into a jump gather).
- **Dribble**: `dribble: [t0, t1]` bounces a ball from the near hand to the floor once per stride (drawn in world-down
  space, ground shadow ellipse, 0.84 squash at the floor). Stop the dribble on the gather key.
- **Ball flight** (`ballmath.ts ballAt`): parabola to the apex then into the rim, floor bounce with a 0.84 squash for ~1 f,
  ground shadow under the ball; `HoopNet` shakes the rim + net (`exp(-5.5 s) sin(2 pi 6.5 s)`) after the swish.
- Head + eyes follow the ball up with `look_up` during the flight; then `proud` on the swish.
- `blinks: [t...]` forces crisp 5-frame blinks at chosen beats (eyes must open with visible blinks while working).
- `wrist: [t0, t1]` turns the wrench grip (1.6 Hz) on a bench prop: a working hand, not a static pose.
- Waves oscillate (2.2 Hz, +-0.03 x, +-0.35 rad). Dust puffs only on takeoff + landing, fade `(1-u)^1.6` over 0.8 s.
- Arm presets added: `pocket` / `pockets` (hand tucked, pocket lip drawn: no hand on the belt), `gather` (both hands
  low on the ball before a jump), raised `water`, `wrench` / `wrench_up` at the bench height.

## 6. Manifest (`showcase.ts`)
`Beat = { id, from, dur, set: court|balcony|garage|insert, cam, cam9, actors[], ball?, vfx[], captions[], badges[], insert[], title?, cast? }`.
Times inside a beat are seconds from the beat start. `cam` frames 16:9, `cam9` frames 9:16 (always author both: portrait
needs its own, tighter camera; never reuse the landscape camera). Actors: `{ id, mode: stand|walk|run|seated, path[], keys[], talk[], jump?, prop?, dribble?, blinks?, wrist? }`.
Cameras are `CamTrack = { a, b, ease?, keys?: [{ t, k, ease? }] }` (`camAt` in `runtime.tsx`, pure, shared by the WebGL
camera and the overlay projection): one connected move per shot, with mid keys for a beat (e.g. a lower heroic angle on a
jump, a higher wide angle on a balcony). Variety comes from camera height / fov only: zero render cost.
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

- v1.1 modular cast (same box, same 90-frame windows, mean of 2 interleaved runs, includes startup):

| Run | 16:9 1920x1080 | 9:16 1080x1920 |
|---|---|---|
| v1 walk (67f2482) | 305 ms | 281 ms |
| v1.1 walk (modular cast) | 294 ms | 287 ms |
| `H25CrowdBench` family only (3 puppets) | 291 ms | |
| `H25CrowdBench` family + 4 held calm extras | 323 ms (+11 %) | |

  Modular specs compile once per spec (memoized), so the cast change is speed-neutral; a held calm extra costs ~8 ms/frame.
- v1.2 full 900-frame renders (same box, swangle, concurrency 2, JPEG, includes startup + encode):

| Full render | 16:9 1920x1080 | 9:16 1080x1920 |
|---|---|---|
| v1.1 (28357d4) | 184.2 s, 205 ms/frame | 173.9 s, 193 ms/frame |
| v1.2 (planted gait, dribble, HoopNet, keyed cameras, flush) | 173.9 s, 193 ms/frame | 150.8 s, 168 ms/frame |
| v1.3 (12-principles motion pass, restored contact blob) | 161.5 s, 179 ms/frame | 142.3 s, 158 ms/frame |
| v1.4 (elbow IK, wrench grip, ball carry, mustache smile) | 193.8 s, 215 ms/frame* | 171.0 s, 190 ms/frame* |
| v1.5 (stray-oval fix, 1.45x ball, arm/smile/eyes polish) | 150.8 s, 168 ms/frame | 129.9 s, 144 ms/frame |

  *v1.4 was measured on a slower box. Same-box A/B on 9:16: v1.3 (72bc9dd) 200 ms/frame, v1.4 206 ms/frame (within the
  ~5 % run-to-run noise): the v1.4 fixes are speed-neutral.

  Acting / physics / camera keys are pure math and add no measurable cost; dribble and blink redraws are bounded by `poseKey`.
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
- 2D sheets: `H25CastTurnaround`, `H25ExpressionSheet` (`--props='{"cast":"mother"}'` etc.), `H25HandSheet`,
  `H25RoleLineup` (family + roles + seeded extras, front and three-quarter, each with its default prop).
- Crowd cost: `H25CrowdBench` (`{"extras":false}` = 3-character baseline, `true` = + 4 held extras).
- Occlusion: Mother behind the railing / flower boxes, Father behind the workbench, ball through the rim.
- Legacy pixel check: `StyleV9` 0-2, `StyleV8` 0-2, `FigureHeroLegacy` 0-2, `MotionCheckV10` 45, `Longform16x9` /
  `Short9x16` 45 + 330 identical to their baselines.
