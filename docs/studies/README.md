# Channel studies: how to learn a new reference channel (repeatable)

Goal: take a reference channel, measure every frame, look at every shot, and turn what works into **our own** named, reusable
parts. Numbers and rules go into this folder. Reference frames, videos, captions and sheets never enter the repo.

| Study | Channel | Date | Videos | File |
|---|---|---|---|---|
| 1 | TOI (@TOI-Histoire) | 2026-12 | latest 20 | [toi-2026-12.md](toi-2026-12.md) |
| 2 | RicksClips3000 (@RicksClips3000), camera only | 2026-12 | 7 Shorts | [ricksclips-2026-12.md](ricksclips-2026-12.md) |

## The rule that decides everything
Learn the **pattern** (what kind of shot, how fast, what the body does, what the light says). Never trace or copy a character,
logo, sign, title card or a shot-for-shot scene. Every pattern is rebuilt with our hero, our navy ink, our palettes, our sets.

## Steps (about one working session for 20 videos of 15-20 minutes)
0. `git switch -c feat/h25-<channel>-study main`. Read the "what we already have" lists first: `.claude/skills/hybrid-25d/references/engine-map.md`
   and `rules/HYBRID-25D-V3.md`. Anything already there is not a finding.
1. **List and fetch** outside the repo (scratch folder). 480p is enough. One video at a time or three side by side:
   `yt-dlp --flat-playlist --print "%(id)s|%(title)s|%(duration)s" "https://www.youtube.com/@<handle>/videos" | head -20`
   `yt-dlp -f "bv*[height<=480]+ba/b[height<=480]" --write-auto-subs --sub-langs "<lang>-orig" --sub-format json3 -o "<scratch>/vid/%(autonumber)02d_%(id)s.%(ext)s" <ids>`
   Ask for the original caption language only (asking for a translated one gives HTTP 429). Note every video that cannot be read.
2. **Measure every frame**: `py tools/channel_study.py measure <video> <scratch>/an` (40-60 s per 20-minute file, three at a time).
   Then `py tools/channel_study.py summary <scratch>/an <scratch>/an/summary.md`. This gives cuts per minute, shot length, cuts in the
   first 30 s, held and doubled frames, camera share, saturation, brightness, warmth.
3. **Look at every shot**: `py tools/channel_study.py sheets <video> <scratch>/an`, then read every sheet. Write one block per video in a
   running notes file at once (places, people, tricks); do not keep it in your head.
4. **Look at motion frame by frame**: `bursts` finds the strongest uncut body motion; `strip <video> out.jpg 2:21 2:23 --fps 24`
   for any other moment. Count frames: anticipation, contact, overshoot, hold, who moves first.
   **Camera** (every frame: pan, zoom, roll, speed): `py tools/camera_study.py measure <video> <scratch>/cam`, one video at a time, then `report`, `moves`, `rests` on the folder, and `strip` / `cuts` to look at the fast moments.
   If YouTube asks for a sign-in, stop there: study what has arrived and write the number of videos into the study.
5. **Look at speech**: `speech <video> <captions.json3> <scratch>/an` for words per minute, words per shot, where cuts fall.
6. **Measure our own last video the same way.** The gap table (ours next to theirs) decides what to build first.
7. **Sort findings** into: faces, cast, motion, speech, camera, sets, vehicles, effects, devices, story and pacing. For each one write:
   what it does for the viewer, do we have it, what to build, its name in our pack.
8. **Build additively**: new files (`*3.ts`, then `*4.ts`), new names, opt-in fields. A default pixel must not change. Never edit Stick3D files.
9. **Prove it**: check sheets for every new part, layout check, type check, then the cloud stills job with the full regression
   (`stills-h25-<name>` tag). Episode baselines must come back identical.
10. **Teach it**: study file here, `SKILL.md`, `engine-map.md`, `rules/HYBRID-25D-V3.md`, `rules/ACTION-LIBRARY.md`. Delete the scratch media.

## Time and disk
20 videos of 17 minutes are about 2.5 GB at 480p plus 0.2 GB of sheets. Delete each video as soon as its sheets and strips are read
if the disk is tight. The JSON files and notes are small; they carry everything the documents need.
