---
name: hybrid-25d
description: Build Hybrid25D videos (engine v1, style="v2", kit 3), which put flat 2D cel characters (navy-inked canvas puppets) inside an un-outlined low-poly 3D world. Use for 2D-on-3D family and slice-of-life stories with the Son / Mother / Father cast, or any time the user names Hybrid25D, Hybrid25D16x9 or Hybrid25D9x16, or says "check ref" / "check the refs" (new screenshots or videos in `refs/` or `ref/`). Also use for "study this channel" / "learn from this channel" requests. Do not use for stickman stories, which stay on Stick3D V10 (Longform16x9 / Short9x16, CLAUDE.md + MASTER-PROMPT.md).
---

# Hybrid25D v1 skill

Separate engine. It does not replace or change the Stick3D V10 skill (`CLAUDE.md`, `MASTER-PROMPT.md`, `rules/`).
Format: long-form 16:9, 1920x1080, 30 fps (demo `Hybrid25D16x9`); 9:16 (demo `Hybrid25D9x16`) only when a 9:16 Short is explicitly requested (1080x1920).
Look: `style="v2"` ON, `lookV2: false` (the default, leave the prop out). They are two different switches: never turn `lookV2`, `ssaa` or `softShadows` on unless the owner explicitly asks.
Decide technical choices yourself, state them in one line.

## Read first
0. `rules/HYBRID-25D-V3.md`: **kit 3, the default toolbox for every new video**: pacing, 48 roles + unlimited extras, 53 new expressions (73 in all), props,
   motions, the fluid motion layer (stage prop `fluid`, on for every new video), word-timed speech, `cam3` cameras, camera flow (`live3`, `flow3`: calm camera inside a scene, one fluid move where the scene changes, V3 section 7b, with the list of when NOT to move), 39 sets with detailed streets, rooms and car interiors, light, vehicles, effects, animals, story devices. Its section 1 is the quality bar.
1. `rules/HYBRID-25D-V1.md`: look, cast, 2D-on-3D architecture, expression system, motion rules, speed guardrails, checks.
2. `references/engine-map.md`: which file does what and the API you build with.
3. `references/manifest.md`: the `Beat[]` manifest fields, with a worked beat.
4. `templates/beat-template.json` + `templates/Video.tsx.template`: copy these for a new video.
5. `docs/ref_style_guide.md`: the owner's style and camera bible (clarity, world, crowds, acting, camera, pacing, transitions,
   explainers, FX). Every new video follows it by default (`style="v2"`, `shadowMode="crisp"`, `fluid`; `polish` comes with it).

## Standing rule: "check ref"
The owner drops screenshots and videos in the local `refs/` (or `ref/`) folder. When they say "check ref" or similar, do all of this
without asking them to describe anything:
1. `py tools/ref_scan.py`: lists new / changed files and samples every new video with ffmpeg (contact sheets, cut list) into
   `refs/.analysis/`. No 3D rendering.
2. Look at every new image and every contact sheet yourself. Note what is NEW: clarity, set and prop detail, crowd variety,
   acting, camera moves, pacing, transitions, FX.
3. Merge the new rules into `docs/ref_style_guide.md` (keep the old ones) and add a line to its log.
4. Apply them to the current work and name what changed. Missing engine support -> add an opt-in part, HUD or helper.
5. `py tools/ref_scan.py --done`, then `--clean`.
Craft only: never copy a reference's characters, logos, text, places or story. `refs/`, `ref/`, `audio/`, `out/` stay git-ignored:
never stage them, their frames or their sheets.

## Standing rule: "study this channel"
When the owner names a channel to learn from, follow `docs/studies/README.md` from start to end (list, download low-res, measure every frame with
`tools/channel_study.py`, look at every contact sheet, write `docs/studies/<channel>-<yyyy-mm>.md`, compare with kit 3, build only what is
new, check with `kit-h25-*` stills, update `rules/HYBRID-25D-V3.md`). Learn craft, never copy characters, logos, signs or shots.

## Workflow (script + voiceover -> video)
0. `import * as K from "../../hybrid25d/kit3"` in the episode. Use kit 3 names first; the older parts below still work and mix with them.
1. Script -> beat sheet: one `Beat` per shot, **1.2-2.2 s on average, 4 s at most** (`K.PACING3`, `K.cutPlan3`, `K.pacingCheck`), a new place or state every 20 s. Frame-0 hook: something is already moving on frame 0.
2. **Just-In-Time Rich Detail Bar** (V3 section 1b): list the vehicles and places of this script, upgrade only those that are still simple (`docs/FOLLOW-UPS.md` section 2) or new, save them into the kit, then block shots.
   Pick sets (kit 3: `...K.place3("cafe3")`, spots in `K.SPOT3`; older: `court`, `balcony`, `garage`, the school sets; add a builder in `engine/src/hybrid25d/sets/` when a story needs a new place,
   reusing `kit3d.ts` builders). Author `cam` (16:9) for every 3D beat; `cam9` (9:16) only when a 9:16 Short is explicitly requested (1080x1920).
3. Cast: the family (`son`, `mother`, `father`), role presets (chef, teacher, student, friend_a, friend_b, doctor, driver,
   shopkeeper, barista, elder) or `extra_<seed>` by id; anyone else = a `cast` entry in the beat / stage (`{ role, override }`,
   `{ extra: true, seed }` or a full `CharacterSpec`). Missing hat / uniform / hair / prop -> add a part in `parts/`
   (rules §2 "Adding a part"), never a one-off drawing in a video file. Extras: `calm: true`, held poses.
   For `style="v2"` videos start from the character library `engine/src/hybrid25d/characters.ts`: `castPresets` (locked named cast),
   `crowdPresets` (20 reusable people), `makePerson(seed)`, `crowdRow` / `antiTwin` (no look-alikes side by side), `CROWD_POSES`,
   `back: true` for back views. New recurring person -> new preset there, then check `H25CastLineup`. Fill every public place.
4. Actors: paths, keys (expr / arms / view / facing / look / blush / glow), `talk` ranges from the voiceover word timings
   (`tools/prep_voice.py` words.json), jumps and props. When a character speaks on screen use `speech` (`K.wordsOf`, `K.castSpeech`, `K.listenKeys`)
   instead of `talk`: mouth, brows, blinks, nods and hands then follow the words. Body acting = `gait` + `acts`. Expressions only from `EXPR`; add a preset there if one is missing.
5. Inserts for explanations (`insert` beats): the `cutaway` HUD (`cutaway.tsx`, data-driven grip / force cross-section) first, then `sneaker_macro`, `cross_section`, or a new HTML/SVG insert in `inserts.tsx`.
6. Create `engine/src/videos/<Name>.tsx` from the template, register its 1920x1080 comp in `Root.tsx` (a 1080x1920 comp only when a 9:16 Short is explicitly requested (1080x1920)).
   Before any still: `node scripts/h25-kit3-smoke.mjs` when the kit changed, and `node scripts/h25-layout-check.mjs` (cut posters, clipped heads, stacked arrows, shots without drift).
   Sound (V3 section 6b): `node scripts/h25-sound-plan.mjs <beats> <sound.json>`, then `tools/score.py mix` and `check`: one low background for the whole video, soft effects, 0 findings.
7. Stills of every beat in the 16:9 comp (and in the 9:16 comp of a requested Short) + the 2D sheets (+ `H25RoleLineup` when the cast changed); fix anything below the reference sheets; then render.
8. Commit engine additions + manifest (never media), push to the session branch.

## Pre-approval checklist (before showing any still; full wording in the root `RULES.md` section 8)
- [ ] `node scripts/h25-layout-check.mjs` is clean (add `--pointers` to print where each pinned pointer lands).
- [ ] Prop-anchored pointers: leaders use `on:` and land on the prop; no callout box over a bystander's shoes.
- [ ] UI safe margins: dials, badges and gauges at least 60 px inside the frame, nothing clipped.
- [ ] Cutaway force labels: `PUSH` / `PULL` applied, `GRIP` friction, `GLIDE` only for unresisted motion.
- [ ] Contact shadows: every floor and tabletop prop is grounded, no hover gap.
- [ ] Posters keep their top edge; stacked arrows are clearly apart.
- [ ] Micro-motion: drift on every hold, passerby wipes on motivated transitions, no frozen frames.
- [ ] Prop contact: hands close on a real handle that moves or resists; PUSH / PULL arrows sit on hand and sole contact points (lint `contact`) and match the slide direction (Newton 3).
- [ ] Natural hands and arms (V3 section 4): human hands, no fist without a reason, knuckles outside and thumb inside on near hands, elbows hang (never behind the head), heavy things go down with a kneel; `h25-shot-check.mjs` 0 findings, then every still by eye.
- [ ] Prop state: worn / dropped props and tipped furniture stay as they were in every later shot until shown picked up or reset; slides have real clearance.
- [ ] Ink and units: earlier strokes persist through every writing keyframe; every equation line carries its units.
- [ ] Dialogue and pointers: bubbles next to their speaker, not over a silent neighbour (lint `bubble`); interior callouts aim at the empty space or prop centre.
- [ ] Small props and pills: taped or patched props high-contrast before their card; paired cutaway pills one width and one font size.
- [ ] `node scripts/h25-acting-check.mjs` clean; no walk warning from `h25-sound-plan.mjs`; `score.py check` 0 findings.
- [ ] Every vehicle and place of the script meets the detail bar; role things only in their role (fare meter only in a taxi).
- [ ] The regression stills (v1.5 + every approved act) are pixel-identical.

## Hard rules
- Ink `#16223B` only on characters + hero props; the 3D world is never outlined.
- No raster crops of references, no white backing cards/sticker borders, no noses, no per-shot costume changes
  (one `CharacterSpec` per actor id for the whole video).
- Keep `frameloop="never"` + `RenderOnce` last; no `ModelGLB`; no CSS blur/DOF/bloom/filter.
- Puppets redraw only when `poseKey` changes. Cutout default `blend`. Shadow default `decal`.
- Never edit Stick3D files (`episode.tsx`, `toon.tsx`, `set10.tsx`, `puppet.ts`, StyleV8/V9, FigureHeroLegacy, MotionCheckV10,
  Longform16x9, Short9x16). Legacy stills must stay pixel-identical.
- Do not trigger GitHub Actions renders or merge to `main` without the owner's go-ahead.
