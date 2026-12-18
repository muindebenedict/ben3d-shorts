# Hybrid25D v2 audit: reference craft vs v1.5, and what v2 changed

Scope: one local measurement pass over 16 short reference clips of a professional 2D-on-3D cartoon channel ("the
reference", TOI), used **only to measure craft** (cut rhythm, timing, lighting bands, line/shading ratios, overlay grammar).
Nothing from the reference is copied, traced or embedded: no frames, characters, logos, scripts or titles. Every v2
character, prop, set, overlay and caption is our own. All clips, stills, sheets, strips, metrics and comparison PNGs stay in
`99-refs/toy/` (gitignored); this file holds numbers and rules only.

**Labels:** **measured** = computed by `99-refs/toy/extract_refs.py` / `analyze_refs.py` (ffmpeg scene cuts at 0.22 / 0.35,
freezedetect, frame-difference motion at 320x180, HSV / luma stats on 20/50/80 % stills). **(est)** = an estimate (a pixel
heuristic or read by eye off contact sheets). Treat (est) values as direction, not spec.

## 1. Source set (measured)
16 clips, all 1280x720 at 25 fps (3 were fetched video-only after an audio-format 403). Groups: action/sport (4),
dialogue/story (4), dialogue + action mix (4), water/cinematic (4).

| clip | shots | cuts/min | median shot s | held % | cam moving % | twos idx | sat | val | key:fill (est) | warm | ink (est) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1_jumps_dial | 16 | 28.2 | 1.76 | 6.2 | 31.0 | 0.114 | .34 | .684 | 2.14 | -22.6 | #2D1E59 |
| 1_jumps_open | 22 | 34.7 | 1.72 | 7.5 | 60.5 | 0.047 | .337 | .753 | 2.48 | 8.5 | #19192F |
| 1_jumps_plane | 33 | 34.1 | 1.40 | 9.9 | 8.4 | 0.044 | .317 | .735 | 2.01 | -4.7 | #381968 |
| 1_jumps_replay | 13 | 43.3 | 1.24 | 21.4 | 43.0 | 0.078 | .436 | .658 | 2.91 | 28.3 | #191725 |
| 2_mem_alley_end | 12 | 20.6 | 2.88 | 8.8 | 25.2 | 0.028 | .376 | .424 | 1.89 | 6.4 | #161D5E |
| 2_mem_cctv_rain | 10 | 23.1 | 1.92 | 34.2 | 1.7 | 0.362 | .35 | .367 | 2.34 | -27.1 | #16222A |
| 2_mem_open | 16 | 27.4 | 1.78 | 28.3 | 18.2 | 0.054 | .343 | .655 | 2.13 | -9.3 | #250754 |
| 2_mem_studio_dad | 17 | 31.9 | 2.04 | 21.4 | 5.6 | 0.085 | .547 | .476 | 3.17 | 41.9 | #290F0D |
| 3_lang_diorama | 18 | 36.0 | 1.58 | 8.0 | 35.6 | 0.023 | .379 | .551 | 2.35 | -1.4 | #1E1F28 |
| 3_lang_penalty | 14 | 38.2 | 1.38 | 2.6 | 69.4 | 0.015 | .408 | .726 | 2.13 | 16.4 | #201331 |
| 3_lang_plane_open | 22 | 37.7 | 1.46 | 6.6 | 51.8 | 0.044 | .406 | .737 | 2.27 | 28.2 | #231544 |
| 3_lang_tablet | 20 | 42.9 | 1.48 | 4.9 | 54.8 | 0.063 | .566 | .666 | 2.46 | 71.8 | #2E0E48 |
| 4_water_abyss | 13 | 22.9 | 2.56 | 7.2 | 13.2 | 0.030 | .662 | .306 | 2.14 | -22.6 | #00061B |
| 4_water_biolum | 7 | 14.0 | 3.52 | 17.1 | 29.1 | 0.076 | .667 | .238 | 2.35 | -36.5 | #0B1629 |
| 4_water_ferry_cine | 16 | 27.4 | 2.30 | 3.8 | 39.0 | 0.020 | .492 | .476 | 1.61 | -49.8 | #0B0A08 |
| 4_water_pool_open | 17 | 28.3 | 1.60 | 0.4 | 83.2 | 0.000 | .53 | .89 | 2.08 | -65.1 | #1C138F |

"held %" = frames identical to the previous frame. "twos idx" = share of motion frames that repeat a pose (0 = on ones).

## 2. Camera and cut grammar (measured unless marked)
- **266 shots**, median **1.68 s** (42 f @ 25), mean 1.98, p10 0.72, p90 3.40. Histogram <0.5 / 0.5-1 / 1-1.5 / 1.5-2 / 2-3 /
  3-4 / 4-6 / 6+ s = 12 / 44 / 55 / 54 / 60 / 24 / 13 / 4.
- **Action:** 34.6 cuts/min, median 1.44 s (IQR 0.96-2.15), camera moving 42.5 % of frames, held 9.5 %.
- **Dialogue/story:** 32.3 cuts/min, median 1.64 s (1.20-2.28), camera moving 31.9 %, held 13 %.
- **Cinematic/underwater:** 23.6 cuts/min, median 2.16 s (1.48-3.12), camera moving 41.1 %.
- **Diegetic footage (CCTV):** camera moving 1.7 %, held 34.2 %, twos index 0.362: the footage itself is stepped (low fps);
  everything else animates on ones (twos idx 0.00-0.11).
- **Holds** (run length of identical frames): 1 f: 259, 2: 55, 3: 17, 4: 5, 5: 5, 6+: 57. Freezes >= 0.4 s: 45, median 0.6 s,
  max 1.92 s. Holds are punctuation (a reaction, a reveal, a CCTV still), not a frame-rate saving.
- Shot types (est, from contact sheets): establishing high/top-down ultra-wides, low and worm-angle hero shots, dutch tilts
  on tension, OTS with a back-of-head foreground, tele CU/ECU for dialogue (head 40-90 % of frame height), POV hand
  inserts, macro prop inserts with a HUD pill, foreground layers (fences, rails, glass).
- Transitions (est): >90 % hard cuts; whip pans and short zoom punches inside action; dips/flashes at act changes.

## 3. Twelve principles: craft matrix (reference vs v1.5 vs v2)
| principle | reference (est from bursts/strips) | v1.5 | v2 |
|---|---|---|---|
| squash & stretch | ball + landing squash, 2-4 f | ball squash on bounce | + `squashStretch(vy, impact)` helper; landing ring + asymmetric dust |
| anticipation | 4-8 f crouch / wind-up before every big move | 6 f crouch on the jump | + `anticipate(x, back, split, over)` |
| staging | one read per shot, CU for dialogue | MS/MLS mostly | `camera.ts` sizes/angles/lenses; tele CU dialogue beat |
| straight-ahead / pose-to-pose | pose-to-pose, eased | key poses + ease | unchanged (+ `EASES.snap/heavy/floaty/settle`) |
| follow-through / overlap | hair, scarves, props lag | head/arm settle | v2 head-turn headK interpolation (no 1-frame view pop) |
| slow in / out | everywhere; snaps on comedy | cubic in/out | + `snap`, `overshoot` camera eases |
| arcs | ball + hand arcs | ball arc only | + `arcPath(p0, p1, h, u)` |
| secondary action | blink, breathing, ear / blush warmth | blinks, blush stages | + quantized `breathe()` for stand / seated |
| timing | ones for characters, stepped footage, 0.6 s holds | ones | + `step: 1 or 2 or 3` per beat (characters only), CCTV footage steps the whole shot |
| exaggeration | big expressions, ECU reactions | expression presets | speech cards + CU framing to sell them |
| solid drawing | white heads with a soft lavender crescent, violet ink | flat fills, navy ink | v2 crescent + indigo ink `#271B52` |
| appeal | head ~28-29 % of the figure (full body, est) | teen head ~38 % | v2 `headShare 0.82` -> ~31 % (est) |

## 4. Gap table: v1.5 vs reference (before v2)
| area | reference | v1.5 | v2 action |
|---|---|---|---|
| cut rhythm | median 1.7 s, 30-42 cuts/min | 5-6 s beats | `PACING`, `cutPlan()` (shot plan inside a beat) |
| camera | moving 32-43 %, low/high/dutch/OTS, shake | linear dolly / push | presets + `orbitArc`, `whipIn/Out`, `punchIn`, `handheld`, `impactShake`, roll |
| ink | violet-indigo (#1C172C to #2D1E59, est) | navy #16223B | `INK_V2 #271B52` (v2 style only) |
| head shading | soft lavender crescent on white heads | flat | crescent alpha 0.75, `#D6D0E4` |
| proportions | head ~28-29 % (est) | 38 % teen | headShare 0.82, headWidth 0.84 |
| lighting | 8+ bands (night, rain, interior, CCTV, underwater, abyss, biolum) | one daylight | `lighting.ts` 10 bands |
| ambient FX | rain, bubbles, silt, bioluminescence, fish schools, motes | none | `ambient.tsx` 6 kinds x 3 depth layers |
| frame-in-frame | CCTV, camcorder, phone chat, video player, live stream, glass/mesh | none | `frames.tsx` 8 kinds + speech cards + transitions |
| cast shadows | hard building / tree shadows on the ground | actor decals only | `shade.tsx` analytic ground shadows (v2) |
| DOF | strong background blur in CU | none | focus haze via band fog (approximation; no blur pass by rule) |

## 5. The 3 v1.5 bugs (fixed; before = `HEAD` 6a312d3 rendered in a temporary worktree, after = working tree)
1. **Side-dial leader line** (`inserts.tsx` `MacroPropInsert`): the leader rose vertically through the lace bow and stopped
   short of the pill. Now the pill box is computed (font-size based), the leader runs from the dial ring to the nearest pill
   edge with an end dot, angled away from the laces (portrait pill sits up-left). Verified f735 (9:16).
2. **White neck under the blush** (`rig2d.ts`): v1.5 kept the neck at base skin (248,247,244) under a flushed face (chin
   ~ (242,177,182)). The neck is now keyed to the rendered flush: about 60 % at the jaw and 55 % at the collar
   (f640 sliver (243,201,203)). Pass 1 used `skinFor` (only 24 % red), so a near-white (246,227,226) sliver remained;
   pass 3 fixed it.
3. **Ball shadow + dust** (`Stage.tsx`, `inserts.tsx`, `showcase.ts`): the shadow texture's fill line had been swallowed
   by a comment, and the ball flight ignored the 6.4 cm court slab, sinking the ball into the court. Now: a real radial
   shadow, elongated along the sun vector and fading with height; a contact core on touch-down; the flight is offset by
   `S.ground`; height uses the visible radius. Dust is directional: 6 leading and 3 trailing puffs, ground ellipse,
   ballistic grit, with `dir` / `power` per event. Also restored 2 balcony keys swallowed by a comment (the front-turn
   "smirk" and "talk").

## 6. QA and parity passes
QA comps: `Hybrid25DV2-16x9` / `Hybrid25DV2-9x16` (900 f, `showcaseV2.ts`, style "v2"):

| beat | frames | what it covers |
|---|---|---|
| jump | 0-149 | action, squash / shadow / dust, impact shake, whip out |
| v2_dialogue | 150-269 | tele CU, golden band, focus haze, speech card |
| v2_rain | 270-389 | night_blue, rain, dutch + handheld, rim halo |
| v2_cctv | 390-509 | CCTV band + frame, 12 fps stepped |
| walk | 510-689 | blush, characters on twos |
| insert | 690-809 | side dial |
| finale | 810-899 | camcorder REC frame, title |

The v1.5 comps stay as the baseline: they always reset style to v1. Their pixels changed only at the 3 bug fixes.

Burst: 12 frames at 10 fps over the jump (f80-113), tiled 4x3. Comparison PNGs pair a reference still with ours, same metrics.

**Before / Target / After** (whole-frame metrics; the reference and ours show different scenes, so only grade numbers are
comparable):

| pair | metric | target (ref) | before (v1-look / pass 0) | after (pass 2-3) | note |
|---|---|---|---|---|---|
| daylight action | sat / val / warm | .364 / .705 / +25.5 | .401 / .558 / +40.1 | .365 / .538 / +28.8 | val gap = white facades vs our stucco (content) |
| daylight action | key:fill (est) | 2.57 | 1.53 | 1.56 | ref contrast comes from huge building shadows across the frame. `shade.tsx` adds them where geometry casts them |
| dialogue CU | sat / warm | .495 / +35.0 | .538 / +55.6 | .513 / +51.3 | our balcony door is warm wood (content) |
| rain / night | val / dark % | .400 / 36.9 | .270 / 82.1 | .344 / 39.5 | night band lifted (pass 1) |
| rain / night | warm | +12.4 | -21.5 | -20.5 | deliberate: ours is moonlit blue, the ref has a warm window |
| CCTV overlay | sat / val / warm | .350 / .364 / -26.9 | .100 / .277 / -2.9 | .408 / .337 / -32.7 | pass 1 desat 0.75 -> 0.42; pass 2 teal colour-blend + lift |
| ink (est) | hex | #19192F-#2D1E59 | #16223B | #271B52 | measured on line pixels |

Passes:
- **Pass 1:** `day2` band (brighter and whiter sun, less fill) on court beats; night_blue lifted; golden grade eased;
  CCTV desaturation 0.75 -> 0.42.
- **Pass 1b:** pitch-based `frame()`. v2.0 clamped camera height, which collapsed high angles to top-down. Portrait
  coverage is now x1.3. The dialogue beat became a tele CU (landscape) / MCU (portrait).
- **Pass 2:** analytic ground cast shadows (`shade.tsx`); teal colour-blend + lift for CCTV.
- **Pass 3:** neck keyed to the rendered flush. The band grade moved into a WebGL blend quad, so HUD and captions stay
  ungraded. Rain batched into one path per depth layer.

**Speed** (laptop, SwiftShader `--gl=swangle`, concurrency 1, 60-frame bursts at 1080x1920, wall time including bundling;
relative numbers only, the cloud budget of <=150 ms/frame is checked on the cloud box):

| shot | wall time | vs v1 court |
|---|---|---|
| v1 court | 76 s | baseline |
| v2 court | 77 s | about 0 |
| v2 rain | ~97-104 s | +27-36 % |
| v2 rain without the rain layer | 86 s | +13 % |

Rain alone is ~+20 %, from CPU stroke rasterization, not DOM count. Rule: rain `density <= 0.8` on beats > 3 s, or keep
rain beats short (the reference's rain shots are 1-3 s anyway).

### 6b. Cloud benchmark (2026-12-18, commit 0f1c721 + `fxMode` prototype)

**Setup:**
- Box: fresh cloud container, 4 vCPU Xeon @ 2.1 GHz.
- Render settings: `--gl=swangle`, concurrency 2, JPEG frames, h264.
- Method: bundle once, one shared browser, 30-frame bursts (no full-length renders).
- **steady** = ms per frame after the first 5 rendered frames. This excludes the 4-7 s per-burst setup, which
  `wall / n` includes.
- Runs:
  - **A:** all 14 bursts x 2 reps, means.
  - **B:** rain variants interleaved x 3 reps, medians. Reps vary up to ±20 %, so compare inside one run.

**Absolute vs. budget:** this box renders the v1.5 comps themselves at 450-600 ms/frame steady, 3.1-3.8x slower than the
box that measured the v1.5 full-render baselines (144 / 168 ms/frame). The absolute 150 ms/frame budget can't be checked
here, so the numbers below are relative to v1.5 court on the same run. **budget-eq** = steady x (144 or 168 / v1.5 court
steady). It assumes **(est)** that the v1.5 court beat costs about the v1.5 full-video average.

| burst (frames) | 9:16 steady | vs v1.5 court | 9:16 budget-eq | 16:9 steady | vs v1.5 court | 16:9 budget-eq |
|---|---|---|---|---|---|---|
| **run B** v1.5 court (30-59) | 477 | 1.00 | 144 | 454 | 1.00 | 168 |
| run B v2 rain beat, rain off (300-329) | 512 | 1.07 | 155 | 555 | 1.22 | 205 |
| run B v2 rain beat, SVG rain (default) | 679 | **1.42** | **205** | 695 | **1.53** | **257** |
| run B v2 rain beat, `fxMode="gl"` rain | 575 | **1.21** | **174** | 530 | **1.17** | **196** |
| **run A** v1.5 court (30-59) | 550 | 1.00 | 144 | 502 | 1.00 | 168 |
| run A v2 daylight court (30-59) | 568 | 1.03 | 149 | 501 | 1.00 | 168 |
| run A v2 rain beat, SVG rain | 706 | 1.28 | 185 | 774 | 1.54 | 259 |
| run A v2 rain, canvas-tile rain (rejected) | 670 | 1.22 | 175 | 671 | 1.34 | 225 |
| run A v2 rain beat, rain off | 518 | 0.94 | 136 | 589 | 1.17 | 197 |
| run A v1.5 garage (360-389) | 528 | 0.96 | — | 556 | 1.11 | — |
| run A v2 CCTV (420-449) | 774 | **1.41** (1.47 vs garage) | 203 | 842 | **1.68** (1.51 vs garage) | 282 |

**Findings:**
1. **v2 daylight costs the same as v1.5:** +3 % / 0 %. The style tokens, crescent, ground shade and grade quad are free.
2. **Rain does push the rain beat over budget.** SVG rain adds +31-35 % of a v1.5 frame on top of the night beat (run B:
   +167 ms over rain-off in 9:16, +140 in 16:9).
   - The cost is rasterizing and compositing one more full-frame layer over the WebGL canvas, not the streak count.
     Canvas tiles (one cached tile per depth layer, 2-4 `drawImage` per frame) still cost +16-28 % over rain-off
     (run A; SVG there +34-37 %).
3. **Cheapest fix, prototyped: `fxMode="gl"`** (`ambient.tsx` `RainGL`, `Stage.tsx`).
   - The same streaks and splash rings are drawn as clip-space triangles inside the existing WebGL pass: one draw call,
     ~2.4k vertices, after the grade (like `GradeQuad`, which removed the same kind of layer for the band grade).
   - Pixel parity with SVG rain: 6 of 518k px differ by > 24 levels (half-res still, f320).
   - It removes 62 % of the rain cost in 9:16 (679 -> 575) and all of it in 16:9 (695 -> 530, inside the noise of
     rain-off 555).
   - It is opt-in: v1.5 comps and the default `"svg"` path are pixel-identical to `0f1c721` (max diff 0).
4. **CCTV is the bigger budget risk:** +47 % / +51 % over the same garage set in v1.5.
   - `frames.tsx` stacks 4 CSS `mix-blend-mode` layers (saturation, multiply, color, screen), plus a scanline gradient,
     a vignette and a 160-rect grain SVG over the canvas.
   - Proposed next step, not done: fold multiply/screen into fixed-function GL quads (as `GradeQuad`), move the
     desaturation into the `cctv` band (sky/lights/`puppetTint`), and re-measure.
5. **Full-video projection (est):**
   - Assumptions: the 900-frame `Hybrid25DV2` QA comp, with v2 daylight/dialogue/walk/insert/finale costed like v1.5 and
     the measured rain and CCTV ratios applied to their 120 frames each.
   - SVG rain: 9:16 ~161 / 16:9 ~191 ms/frame. GL rain: ~157 / ~183.
   - Both stay over the 150 / 175 budgets because of CCTV, so the CCTV fold-in is needed for a full v2 video with
     both beats.
   - A v2 video without CCTV-style overlays projects to ~147-150 ms/frame (9:16) with GL rain.

**Applied:** `fxMode` now defaults to `"gl"` for `style="v2"` (v1 keeps `"svg"`; no v1 beat uses FX). **Rule until the CCTV
fold-in lands:** keep CCTV / camcorder overlay beats
<= 3 s (the reference's CCTV shots are 1.9 s median anyway).

**CCTV grade check** (cloud, 5 stills per aspect over frames 400-500; same metric as the QA table: mean HSV S / V, mean
R-B):

| | sat | val | warm |
|---|---|---|---|
| reference | 0.350 | 0.364 | -26.9 |
| v2 current, 9:16 | 0.411 | 0.314 | -30.5 |
| v2 current, 16:9 | 0.404 | 0.337 | -32.6 |
| `color` layer opacity 0.40 -> 0.30, 9:16 (applied) | 0.346 | 0.309 | -24.5 |
| `color` layer opacity 0.40 -> 0.30, 16:9 (applied) | 0.344 | 0.331 | -26.6 |

- The new value lands on the reference sat/warm in 16:9 (within 0.006 / 0.3).
- val stays ~0.03 low; a screen-lift nudge (0.22 -> ~0.26) is untested.
- It is a one-number change in `frames.tsx` with zero perf cost. Applied after sign-off.

**Tooling fix:** `scripts/h25-stills.mjs` cached the selected composition per comp id, so later jobs reused the first job's
`inputProps`. The cache key is now comp + props.

### 6c. GitHub Actions runner benchmark (2026-12-18, commit 9fb83eb)

**Run:** `bench-hybrid25d.yml` run [50296591931](https://github.com/muindebenedict/ben3d-shorts/actions/runs/50296591931),
triggered by tag `bench-h25-9fb83eb` at `9fb83eb`.
- Runner: `ubuntu-24.04`, **Intel Xeon Platinum 8573C, 4 vCPU, 16 GB**, Linux 7.0.0-1020-azure, Node 22.23.5.
- Settings: `--gl=swangle`, concurrency 2, JPEG + h264. 30-frame bursts, 5 warm-up frames, 3 interleaved reps, median.
- The burst step took 25.8 min. Median per-burst setup was 8.4 s.
- Raw data: artifact `h25-bench-1` (`bench.json` / `bench.md`).
- Reps agree within ±1.5 %, much tighter than the cloud container (±20 %, section 6b).

| burst | frames | 9:16 steady ms/frame | 9:16 vs baseline | 16:9 steady ms/frame | 16:9 vs baseline |
|---|---|---|---|---|---|
| v1.5 court (baseline) | 30-59 | 790 (796, 790, 788) | 1.00 | 772 (767, 778, 772) | 1.00 |
| v2 daylight court | 30-59 | 805 (812, 805, 794) | **1.02** | 778 (778, 785, 777) | **1.01** |
| v2 rain beat, rain off | 300-329 | 874 (874, 881, 861) | 1.11 | 905 (893, 914, 905) | 1.17 |
| v2 rain beat, SVG rain | 300-329 | 1131 (1139, 1131, 1113) | 1.43 | 1207 (1202, 1207, 1209) | 1.56 |
| v2 rain beat, GL rain (v2 default) | 300-329 | 873 (877, 873, 869) | **1.11** | 910 (920, 910, 908) | **1.18** |
| v1.5 garage (baseline for CCTV) | 360-389 | 789 (790, 788, 789) | 1.00 | 857 (857, 858, 846) | 1.00 |
| v2 CCTV (colour 0.30) | 420-449 | 1352 (1358, 1337, 1352) | **1.71** | 1269 (1269, 1281, 1267) | **1.48** |


**Findings (runner):**
1. **v2 daylight is free:** 1.02 / 1.01 of v1.5.
2. **GL rain removes the whole rain cost.** GL vs rain-off is 873 vs 874 (9:16) and 910 vs 905 (16:9). SVG rain had
   added +257 / +302 ms/frame. The rain beat's remaining +11 / +17 % is the night look itself (band, rim halo, dutch +
   handheld), not the FX.
3. **CCTV is now the only big cost:** +563 ms/frame (9:16) and +412 (16:9) over the same garage set, x1.71 / x1.48.
   Per frame, that is more than SVG rain ever cost. It matches the container ratios (1.47 / 1.51) and the 4 CSS
   `mix-blend-mode` layers diagnosis in 6b.
4. **Cloud container vs runner ratios agree:** SVG rain 1.42 / 1.53 vs 1.43 / 1.56; CCTV 1.47 / 1.51 vs 1.71 / 1.48. The
   relative method holds; the container's absolute numbers were just noisier.

**Absolute caveat:** burst steady-state on this runner is 772-857 ms/frame for v1.5 itself. That is 5x the 144 / 168
ms/frame full-render baselines, which were measured on a different (cloud) box with a full 900-frame render. Bursts and
full renders on different machines are not comparable in absolute terms, so the budget is still judged by ratio. A full
v1.5 render on this runner was not measured. That would be the only way to get a runner-absolute budget.

**Full-video projection (est):** the 900-frame `Hybrid25DV2` comp. Rain and CCTV beats (120 f each) use the runner ratios;
the other 660 f are costed at 1.00, from v2 daylight 1.01-1.02 (dialogue / walk / camcorder finale not measured). Scaled
to the 144 / 168 baselines:

| v2 state | 9:16 | 16:9 | budget 150 / 175 |
|---|---|---|---|
| 0f1c721 (SVG rain, CCTV blend layers) | ~166 | ~191 | over / over |
| **9fb83eb (GL rain, CCTV blend layers)** | **~160** | **~183** | over / over |
| GL rain + CCTV at garage cost (blend layers folded into WebGL) | ~146 | ~172 | **within / within** |

**Decision input:** with rain fixed, CCTV's 4 CSS blend layers are what keep a v2 video over budget. Folding them into
WebGL is projected to bring both aspects back under 150 / 175 ms/frame. Every other v2 look measured is at v1.5 cost.

### 6d. CCTV grade moved into WebGL (cloud check, 2026-12-18)

**What changed:** `fxMode="gl"`, the default for `style="v2"`, now draws the CCTV grade in WebGL (`post.tsx` `CctvPostGL`).
- It renders the scene as before, copies the framebuffer (already sRGB, exactly what CSS blends over) into a
  `FramebufferTexture`, then draws one clip-space quad.
- The quad applies the same W3C compositing formulas in the same order and sRGB space:
  1. stage band vignette;
  2. saturation (`#808080`, 0.42);
  3. multiply (`#7FB3B5`, 0.35);
  4. color (`#3E8E93`, 0.30), with `Lum` / `ClipColor` / `SetLum`;
  5. screen (`#2C4A4D`, 0.22);
  6. 1 px scanline every 3 css px from the bottom (0.10);
  7. CCTV frame vignette.
- It takes over the frame through an R3F priority-1 `useFrame`, so there is no second scene render.
- Grain, brackets, `CAM 02` label, REC dot and clock stay crisp SVG on top with plain alpha (no blend mode).
- The grade constants live once in `frames.tsx` `CCTV`, shared by both paths.
- `fxMode="svg"` keeps the CSS layers as the fallback. v1 never takes this path.

**Parity** (full-res stills, frames 400 / 450 / 500, vs `7de2433`; grade = mean HSV S / V, mean R-B over the 3 frames):

| | 9:16 vs 7de2433 | 16:9 vs 7de2433 | 9:16 sat / val / warm | 16:9 sat / val / warm |
|---|---|---|---|---|
| 7de2433 (CSS) | — | — | 0.346 / 0.319 / -25.3 | 0.344 / 0.331 / -26.5 |
| CSS fallback (`fxMode="svg"`) | max 0 (identical) | max 0 (identical) | 0.346 / 0.319 / -25.3 | 0.344 / 0.331 / -26.5 |
| WebGL grade (v2 default) | mean 0.93, max 3-16, 0.001 % px > 8 | mean 0.94, max 3-20, 0.001 % px > 8 | 0.348 / 0.320 / -25.1 | 0.345 / 0.331 / -26.2 |

Notes:
- The WebGL grade sits within 0.002 sat, 0.001 val and 0.3 warm of the CSS look. Its pixels differ by under 1 level on
  average, about 1 level of rounding between Chrome's compositor and the shader.
- The HUD, grain and scanline phase are identical.
- v1.5 (12 frames, both aspects, all beats): pixel-identical to `7de2433`.

**Speed** (this cloud container, 4 vCPU Xeon 2.1 GHz, `h25-bench.mjs --only v15_garage,v2_cctv_css,v2_cctv_gl`, 30-frame
bursts, 3 reps, steady median):

| burst | 9:16 ms/frame (reps) | 9:16 vs v1.5 garage | 16:9 ms/frame (reps) | 16:9 vs v1.5 garage |
|---|---|---|---|---|
| v1.5 garage (360-389) | 526 (526, 517, 552) | 1.00 | 573 (573, 555, 592) | 1.00 |
| v2 CCTV, CSS blend layers | 888 (903, 755, 888) | **1.69** | 733 (811, 718, 733) | **1.28** |
| v2 CCTV, WebGL grade | 570 (570, 568, 640) | **1.08** | 512 (481, 512, 525) | **0.89** |

**Result:** the CCTV penalty drops from x1.69 / x1.28 (runner 6c: x1.71 / x1.48) to about v1.5 cost. The 16:9 0.89 is
inside this box's noise and the static CCTV camera.

**Projection (est, method of 6c):** with the runner's GL-rain ratios and these CCTV-GL ratios, the 900-frame v2 QA comp is
**~148 ms/frame (9:16) and ~170 (16:9)**, within the 150 / 175 budgets.

**Next:** confirm on the runner. The next `bench-hybrid25d.yml` run measures both `v2 CCTV, CSS` and `v2 CCTV, GL`.

### 6e. GitHub Actions runner benchmark #2 (2026-12-18, commit d9a2156: GL rain + GL CCTV)

**Run:** `bench-hybrid25d.yml` run [50309163665](https://github.com/muindebenedict/ben3d-shorts/actions/runs/50309163665),
triggered by tag `bench-h25-d9a2156`.
- Runner: `ubuntu-24.04`, **AMD EPYC 9V74 80-Core, 4 vCPU, 16 GB**, Linux 7.0.0-1020-azure, Node 22.23.5.
  - This is a different CPU from run #1 (Xeon Platinum 8573C); GitHub does not pin the runner CPU model.
  - Compare runs by ratio, not by absolute ms.
- Settings: swangle, concurrency 2, JPEG + h264, 30-frame bursts, 3 interleaved reps, median.
- The burst step took 23.6 min. Median per-burst setup was 6.3 s.
- Reps agree within ±1.5 % (one 715 outlier on the first burst).
- Raw data: artifact `h25-bench-2`.

| burst | frames | 9:16 steady ms/frame (reps) | 9:16 vs baseline | 16:9 steady ms/frame (reps) | 16:9 vs baseline |
|---|---|---|---|---|---|
| v1.5 court (baseline) | 30-59 | 670 (715, 669, 670) | 1.00 | 657 (649, 657, 660) | 1.00 |
| v2 daylight court | 30-59 | 676 (676, 675, 682) | 1.01 | 656 (656, 655, 661) | 1.00 |
| v2 rain beat, rain off | 300-329 | 733 (728, 733, 740) | 1.09 | 771 (753, 771, 773) | 1.17 |
| v2 rain beat, SVG rain | 300-329 | 912 (900, 912, 916) | 1.36 | 974 (971, 978, 974) | 1.48 |
| v2 rain beat, GL rain (v2 default) | 300-329 | 742 (729, 742, 742) | **1.11** | 769 (768, 769, 779) | **1.17** |
| v1.5 garage (baseline for CCTV) | 360-389 | 667 (663, 668, 667) | 1.00 | 720 (720, 723, 720) | 1.00 |
| v2 CCTV, CSS blend layers (`fxMode="svg"`) | 420-449 | 1074 (1070, 1074, 1076) | 1.61 | 1017 (1020, 1001, 1017) | 1.41 |
| v2 CCTV, WebGL grade (v2 default) | 420-449 | 775 (775, 785, 772) | **1.16** | 687 (681, 717, 687) | **0.95** |

**Findings:**
1. **The WebGL CCTV grade is confirmed on the runner.**
   - The CCTV penalty falls from x1.61 to x1.16 (9:16) and from x1.41 to x0.95 (16:9), relative to the same v1.5
     garage set.
   - That saves 299 / 330 ms/frame against the CSS layers on this runner.
   - The 9:16 residual (+108 ms over garage) is the framebuffer copy + full-screen quad + HUD/grain SVG at 1080x1920.
2. **GL rain holds:** 1.11 / 1.17, the same as rain-off (1.09 / 1.17). SVG rain stays at 1.36 / 1.48.
3. **v2 daylight stays free:** 1.01 / 1.00.
4. **Run #1 and run #2 ratios agree within the CPU change:**
   - SVG rain: 1.43 / 1.56 vs 1.36 / 1.48;
   - CSS CCTV: 1.71 / 1.48 vs 1.61 / 1.41;
   - GL rain: 1.11 / 1.18 vs 1.11 / 1.17.

**Full-video projection (est, runner #2 ratios only):**
- Inputs: the 900-frame `Hybrid25DV2` QA comp, with rain (120 f) and CCTV (120 f) at their GL ratios, and the other
  660 f at v2-daylight cost (1.01 / 1.00).
- The dialogue (golden band + focus haze), walk (`step: 2`) and camcorder finale were not burst-measured.
- Scaled to the 144 / 168 ms/frame full-render baselines:

| v2 state | 9:16 | 16:9 | budget 150 / 175 |
|---|---|---|---|
| CSS CCTV + SVG rain (`0f1c721`) | ~164 | ~188 | over / over |
| GL rain, CSS CCTV (`9fb83eb`) | ~159 | ~181 | over / over |
| **GL rain + GL CCTV (`d9a2156`, v2 default)** | **~150** | **~171** | **at the limit / under** |

**Verdict:**
- **16:9 is under budget** (~171 vs 175, ~2 % headroom).
- **9:16 sits at the budget line** (~149-150 vs 150; 149.2 if the other beats cost exactly v1.5, 150.2 at the
  measured 1.01), not clearly under.
- The remaining 9:16 cost is the CCTV residual (x1.16) and the night look of the rain beat (x1.09-1.11).

**Uncertainty:** the projection assumes the 3 unmeasured beats cost v1.5 and that burst ratios equal full-render ratios.
Two ways to settle it on the runner:
- extend `h25-bench.mjs` with bursts for the dialogue / walk / finale beats (cheap); or
- run one full 900-frame render of `Hybrid25D9x16` and `Hybrid25DV2-9x16` on the same runner (definitive).

## 7. v2 rules (apply on top of HYBRID-25D-V1.md)
1. Opt in per comp with `<Hybrid25DStage style="v2" ...>`. Without it, everything is v1.5 (ink, proportions, no crescent,
   no breathing, no ground shadows).
2. Cut like the reference: plan ~1.7 s shots (dialogue 1.2-2.3 s, action 1.0-2.2 s, cinematic 1.5-3.1 s). One read per
   shot. Camera moving 30-45 % of the time. Holds of 0.4-0.8 s only as punctuation.
3. Dialogue = tele CU (landscape) / MCU (portrait). Reactions get their own 0.6-1.0 s cut. A speech card is optional; the
   caption stays.
4. Characters on ones by default. `step: 2` only for crowds, strolls and comedy beats. Diegetic footage (CCTV, camcorder)
   steps the whole shot at its own fps.
5. One lighting band per beat. Dark bands (night, abyss, biolum) get the rim halo automatically.
6. Peak FX restraint: rain / bubbles / biolum on <= 1 beat in 3, and keep them short (speed).
7. Frame-in-frame overlays tell the audience *how* they are seeing the scene (CCTV, phone, camcorder). Never as decoration.

## 8. Modified and new files (all under `engine/`, Hybrid25D only; Stick3D untouched)
- **Modified:**
  - `src/hybrid25d/Stage.tsx`: bands, FX, frames, speech, transitions, stepping, focus haze, rim halo, ground shade,
    GradeQuad, ball fixes, `style` prop.
  - `src/hybrid25d/inserts.tsx`: DustPuffs, dial leader.
  - `src/hybrid25d/showcase.ts`: v2 Beat fields, restored keys, dust dir.
  - `src/hybrid25d/rig2d.ts`: neck flush, headK, crescent.
  - `src/hybrid25d/runtime.tsx`: roll, shake, snap / overshoot eases, SkyDome / Daylight colours.
  - `src/hybrid25d/motion.ts`: timing helpers.
  - `src/hybrid25d/palette.ts`: live `INK` + `setInk`.
  - `src/hybrid25d/build.ts`: `styleP` proportions, style-keyed cache.
  - `src/hybrid25d/performance.ts`: head-turn interpolation, breathing.
  - `src/Root.tsx`: the 2 v2 comps.
- **New:**
  - `src/hybrid25d/style.ts`: style tokens.
  - `src/hybrid25d/camera.ts`: framing, moves, pacing.
  - `src/hybrid25d/lighting.ts`: bands.
  - `src/hybrid25d/ambient.tsx`: FX.
  - `src/hybrid25d/frames.tsx`: overlays, speech card, transition FX.
  - `src/hybrid25d/castkeys.ts`: colour keys, age variants, glow ramp.
  - `src/hybrid25d/shade.tsx`: ground cast shadows.
  - `src/hybrid25d/showcaseV2.ts`: QA manifest.
  - `src/videos/Hybrid25DV2.tsx`: QA comp.
  - `scripts/h25-stills.mjs`: batch stills from a jobs JSON.

## 9. Preset reference
- **Style:** `setH25Style("v1" | "v2")`. V2 = ink `#271B52`, headShare 0.82, headWidth 0.84, crescent 0.75 `#D6D0E4`,
  rimGlow 1.
- **Camera framing** (`camera.ts`):
  - `frame(at, {size, angle, lens, yaw, side, roll, port, scale})`.
  - Sizes: ecu, cu, mcu, ms, mls, ls, els.
  - Angles (pitch): eye 2°, low -13°, worm -27°, high 30°, top 82°.
  - Lenses, vertical fov land/port: tele 24/34, normal 38/52, wide 58/72, ultra 78/92.
  - Named framings: `lowHero`, `highWide`, `closeup`, `topDown`, `ots(from, to)`.
- **Camera moves:** `staticCam`, `dollyIn`, `pullBack`, `trackFollow`, `pan`, `tilt`, `orbitArc`, `whipOut`, `whipIn`,
  `punchIn`, `dutch`, `handheld(amp, freq, seed)`, `impactShake(t0, amp, freq)`, `withShake`, `matchFrom`.
- **Pacing:** `PACING`, `cutPlan(dur, "dialogue" | "action", seed)`.
- **Eases:** CamTrack ease adds `snap` and `overshoot`. `motion.ts`: `stepTime`, `anticipate`, `overshoot`,
  `EASES.{snap, heavy, floaty, settle}`, `squashStretch`, `arcPath`, `breathe`.
- **Lighting bands** (`light:`): day, day2, golden, overcast_rain, night_blue, warm_interior, cctv, underwater, abyss,
  biolum. Or pass a custom `LightBand`.
- **FX** (`fx:`): rain, bubbles, silt, biolum, fish, motes, each with `{density, seed, color, wind, path, speed, count, t0, t1}`.
- **Frames** (`frame:`): cctv, camcorder, vhs_pause, phone, tv, live, glass, mesh, with
  `{label, clock, fps, lines, typing, progress, viewers, inset}`.
- **Other beat fields:**
  - `speech: [{t0, t1, actor, text, small, label, tagColor}]`
  - `transition: {in, out: cut | whip | zoom | flash | dip, frames, dir}`
  - `step: 1 | 2 | 3`
  - `dof: {amount}`
- **Cast** (`castkeys.ts`): `HERO_KEYS` (cobalt, teal, tangerine, plum, grass, coral, mustard, forest),
  `keyed(spec, key, hero | support | extra)`, `ageVariant(spec, child | teen | adult | elder)`, `glowAt(value | state, t)`
  over idle, charging, ready, peak, overload.

## 10. Open items
- DOF is a fog approximation. A real blur would break the no-filter rule and the speed budget.
- Reference key:fill (~2.1-3.2) is still higher than ours (~1.5) on whole frames. The rest of the gap is per-set content:
  shadowed alleys, practicals. Add occluders to `shade.tsx` for each new set.
- CCTV: the grade moved into WebGL (`post.tsx`, 6d). The runner confirms x1.16 / x0.95 of v1.5 garage (CSS x1.61 / x1.41,
  section 6e).
- Budget (6e): 16:9 projects to ~171 (under 175). 9:16 projects to ~150 (at the line). To settle it, burst-measure the
  dialogue / walk / finale beats, or run one full 900-frame v1.5 + v2 render on the same runner.
- Rain: GL rain (v2 default) costs nothing on the runner (6c). Closed.
- CCTV grade: `color` opacity 0.40 -> 0.30 applied (section 6b).
- Age variants and colour keys are tokens only so far; no showcase beat uses `ageVariant` yet.
