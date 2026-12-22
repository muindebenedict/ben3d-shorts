# Handover: Friction Ep 1 ("What If You Could Control Your Friction Every Morning?")

Read this first, then `RULES.md` (root) and `02-videos/friction-ep1/acts2-6-reminders.md`.

## 1. Where everything lives
- Project: `C:\Users\ADMIN\ben3d-shorts`. GitHub: `muindebenedict/ben3d-shorts` (public). Branch: `feat/hybrid-25d-v2`. Never merge to `main` or force-push without being asked.
- Folders git does not carry. Mount or copy them from this computer before any audio, mux or QA work:

| folder | why it is needed |
|---|---|
| `audio/` | the six voice files (source of truth, never overwrite) |
| `out/` | every final, mix, backup, still and check |
| `refs/` | reference images |
| `99-exports/` | delivered copies |
| `engine/node_modules/` | `npm ci` in `engine/` (type check, layout lint, probe) |

- `out/` layout: `act1/ act2/ act3/ act4/ act5_6/ full_episode/ shared/`, each act with `final/ backups/ audio/ stills/ checks/`. Index: `out/README_INDEX.txt`. Run log: `out/full_episode/overnight_run_log.md` (committed copy: `02-videos/friction-ep1/overnight_run_log.md`).

## 2. Acts
Status on 2026-12-22: **the full episode is finished**: `out/full_episode/final/friction-ep1-full.mp4` (copy in `99-exports/`), 29,245 frames, 16:14.83, joined without re-encoding.

| act | frames | starts in the episode | cues | film runs | state |
|---|---|---|---|---|---|
| 1 | 3,976 | 0:00.0 | 42 | approved earlier | final |
| 2 | 7,495 | 2:12.5 | 74 | approved earlier (v2) + patch 50999518140 | final |
| 3 | 7,090 | 6:22.4 | 42 | 50947900123 + patches 50962221436, 50999104651 | final |
| 4 | 5,623 | 10:18.7 | 89 | 50968927401 + patch 50973789994 | final |
| 5-6 | 5,061 | 13:26.1 | 65 | 50971407722 + patches 50974371247, 51001059659 | final |

Every act mix and the full mix are -14.0 LUFS; voiceover and scripts are complete for all acts. To rebuild after any act changes: `py tools/stitch_episode.py probe`, then `audio`, `video`, `mux`.

Script and word timings per act: `02-videos/friction-ep1/act<N>_script.txt`, `act<N>_words.json` (Act 5-6: `act5_6_script.txt`, `act5_words.json`). Beat sheets: `act3_beat_sheet.md`, `act4_beat_sheet.md`, `act5_6_beat_sheet.md`.

## 3. Pipeline map
| step | command or file |
|---|---|
| Shots | `engine/src/episodes/friction/act<N>.ts`: `beat(id, absoluteSecond, (s, d) => ({...}))`; act 5 = Acts 5-6 |
| Sets, props, HUD, poses | `engine/src/hybrid25d/`: `sets/school/`, `items*.tsx`, `hud*.tsx`, `performance.ts`. New things are opt-in, so old films stay pixel-identical |
| Type check | `cd engine && npx tsc --noEmit` |
| Layout lint | `H25_ACT=4 node scripts/h25-layout-check.mjs` (must be 0 findings) |
| Contact probe | `H25_ACT=4 node scripts/h25-probe.mjs <beat> <t,...> --world` |
| Storyboard without rendering | `H25_ACT=4 node scripts/h25-wire.mjs w.json 0.15,0.85`, then `py -I ../tools/wire_sheet.py w.json w_ 6 6` |
| Beats and cues export | `node scripts/ep1-export.mjs 4` |
| Stills on GitHub | tag `stills-h25-a4-<n>` (heroes, one frame per shot, 29/29 regression); `stills-h25-qf-look-a4-<n>` renders only `look_a4.json` |
| Film on GitHub | edit `render_a<act>.json`, push tag `film-a<act>-<x>`. Gate (29/29) -> chunks -> lossless stitch -> seam, freeze and checksum report |
| Patch a film | list chunks in `"rerender"` and give `"old_run"`; the other chunks are reused bit for bit |
| Download | `KEEP=<dir> bash tools/fetch_artifact.sh <run> act<N>-silent <out>` (resumable) |
| Sound | `py tools/audio_mix.py mix ...`, then `mux ...` (video copied, AAC 192k) |

No rendering on this laptop: stills, regression and film all run on `ubuntu-24.04` with `swangle`.

## 4. Known leftovers in finished films
None. The flaws listed after the first build (Act 2 shove arrow and locker grip, Act 3 GLIDE / `360°` / bubbles / glider position, Act 6 cropped Sam) were fixed and re-rendered on 2026-12-22. Films from before that patch: `out/act2|act3|act5_6/backups/*_v2_backup*`.

Rule learned: props that stay on a table through many shots come from one shared list (`SAMS0` / `SAMS` in `act3.ts`), never retyped per shot. The Act 3 lint fails if one goes missing.

## 5. Improvement backlog, most useful first
1. **Real sound effects.** The code-made kit is weak on anything human (laughs, cheers, sneezes, sighs), so those were dropped or replaced by claps and thuds. A small licensed foley pack would lift the whole episode.
2. **Automatic contact checks.** Grounding on slopes is linted; hand-to-handle and hand-to-hand contact is still probed by hand. Put declared contact pairs in the manifest and fail the lint above 3 cm.
3. **"Worn or lying" check.** Flag loose shoes, bags and hats that overlap a character's feet or hands on screen (Act 4's wedge shoes did).
4. **Label placement.** Lint knows faces and shoes, not wall signs. Export sign rectangles from the sets so labels over MAGNET GLIDER, MEGA-VOLCANO and similar fail early.
5. **Stills against film.** Stills are single frames: brick, planks and pleats can shimmer in motion. Render 1-second bursts of high-frequency backgrounds before approving a set.
6. **Passerby wipes in high cameras.** They read as giants from above. Use eye-level cameras only, or add a cloth or prop wipe for high shots.
7. **Animation polish.** Overlap on hair, hood strings and coat hems, softer settles after hard stops, eye darts on long holds, fingers that close on props.
