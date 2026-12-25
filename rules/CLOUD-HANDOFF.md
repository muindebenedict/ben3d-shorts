# Cloud handoff: Hybrid25D (as of 2026-12-18)

Branch for new work: `feat/hybrid-25d-v2` (off `main`). Do not merge to `main` without the owner's sign-off.
Never touch V10/Stick3D files or skills (`episode.tsx`, `toon.tsx`, `set10.tsx`, `puppet.ts`, StyleV8/V9, FigureHeroLegacy,
MotionCheckV10, Longform16x9, Short9x16, `MASTER-PROMPT.md`, `rules/` Stick3D files). No GitHub Actions renders without sign-off.

## Completed
- **Hybrid25D v1 -> v1.5** were built on `feat/hybrid-25d-v1` and merged into `main` as `fa1f7f2` (v1.5 = `71d81db`).
  - v1.5: stray mouth oval fix (`face2d.ts` `drawMouth`), 1.45x basketball everywhere (`metrics.ts` `BALL_R` / `BALL_R3`),
    Son two-hand carry, Father's visible smile (`warm_stache`), no speed lines during the slow dribble, eyes up at the ball.
  - v1.5 benchmark (swangle, concurrency 2, 900 frames): 9:16 129.9 s = 144 ms/frame; 16:9 150.8 s = 168 ms/frame.
  - Docs: `rules/HYBRID-25D-V1.md`; skill: `.claude/skills/hybrid-25d/` (`SKILL.md`, `references/engine-map.md`,
    `references/manifest.md`, `templates/`).
- **v2 branch:** `feat/hybrid-25d-v2` created; `99-refs/` added to `.gitignore` (`dc46206`). No engine changes yet.

## Blocked
- The v2 reference audit needs the 4 YouTube reference videos (16 clips listed in the owner's v2 prompt:
  `D6XqgrcZOCY`, `nezk4fdT-Bg`, `6ftPwJZHuuk`, `lYMMQPGFaTw`).
- From the cloud container, `yt-dlp` 2026.12.12 (even with `[default]` + `--js-runtimes node`) fails with
  `HTTP Error 429` then `Sign in to confirm you're not a bot`.
- Options: run the v2 prompt in a local Claude Code session on the laptop, or upload the clips into `99-refs/toy/clips/`.
  Do not upload a `cookies.txt` to a cloud session.
- No measurements were taken; `rules/HYBRID-25D-V2-AUDIT.md` does not exist yet. Do not fabricate reference numbers.

## Known v1.5 bugs (queued for v2)
All paths are relative to `engine/src/hybrid25d/`.

1. **9:16 sneaker leader line (23.3–24.7 s)**
   - Where: `inserts.tsx` `MacroPropInsert`, line ~44: `<line x1={dial.x + L*0.05} ... x2={lab.x} y2={lab.y + h*0.03}>`.
   - Problem: in portrait the line runs straight up through the shoelace bow and misses the `SIDE DIAL` pill.
   - Fix: start at the dial center and end at the pill's nearest edge, for both aspects.
2. **Son's blush neck gap (20.0–22.0 s)**
   - Where: `rig2d.ts` ~L253–262. The head uses `skinFor(blush)`; the ears warm via `earSkin`.
   - Problem: the neck stays base `SK`, so the flushed face reads as a mask over a white neck.
   - Fix: blend the neck fill at ~55–65% of the head blush.
3. **Court ball landing shadow and dust**
   - Ball shadow: `Stage.tsx` `BallSprite` shadow plane and texture stops. It needs a darker contact core.
   - Dust: `inserts.tsx` `DustPuffs` (L~125) draws small symmetrical puff pairs. Replace it with a directional, asymmetric
     burst that expands and fades. It is spawned from `Stage.tsx` L~111 (vfx `kind` != "ring").

## Open items for v2 (from the owner's prompt, after the audit)
- Write `rules/HYBRID-25D-V2-AUDIT.md` from measured reference frames:
  - cut cadence, shot sizes, camera moves and easing;
  - the 12 principles, ink/proportion ratios, lighting bands;
  - the v1.5 gap table.
- New `engine/src/hybrid25d/camera.ts` presets, callable from `Beat[]`:
  - moves: `static`, `dollyIn`, `pullBack`, `trackFollow`, `pan`, `tilt`, `orbitArc`, `whipPan`, `punchIn`, `handheldDrift`, `impactShake`;
  - framing helpers: `lowHero`, `highWide`, `ots`, `closeup`.
  - No extra WebGL passes or lights.
- Timing helper (characters on twos over a camera on ones), anticipation and squash/stretch, overshoot presets.
- Frame-in-frame overlays: CCTV, camcorder, phone, TV, live chat, glass barrier.
- Lighting-band presets plus ambient FX: rain, bubbles, silt, bioluminescence, fish schools.
- Update the 30 s showcase (`showcase.ts`) to demo the new grammar.
- Keep `frameloop="never"`, `blend` cutouts and cached canvas textures.
- Speed targets: <= 175 ms/frame (16:9, default); <= 150 ms/frame (9:16), only when a 9:16 Short is explicitly requested (1080x1920).
- Then: re-render both MP4s, make Reference / v1.5 / v2 comparison strips, update the docs and skill, and push only to
  `feat/hybrid-25d-v2`.

## Tooling notes
- Checks: `cd engine && npx tsc --noEmit`.
  - Stills: `npx remotion still src/index.ts Hybrid25D16x9 out.png --frame=N --gl=swangle` (`Hybrid25D9x16` only when a 9:16 Short is explicitly requested (1080x1920)).
  - Renders: `npx remotion render ... --gl=swangle --concurrency=2`.
- Before every commit, stage by path and run the CLAUDE.md media guard. Never commit `*.mp4`, `99-refs/` or `99-exports/`.
