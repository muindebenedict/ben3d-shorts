# Stick3D v10: distributed cloud rendering for YouTube

Remotion 4 + Three.js stick-figure animation (toon-inked world, living kinematic puppet rig), rendered **strictly at 30 fps**
in parallel on free GitHub Actions runners (`ubuntu-24.04`, 4 vCPU / 16 GB, CPU-only via `--gl=swangle`).

| Workflow | Output | Composition |
|---|---|---|
| [`render-longform.yml`](.github/workflows/render-longform.yml) | 16:9, 1920x1080, 30 fps, 12-20 min episodes | `Longform16x9` |
| [`render-short.yml`](.github/workflows/render-short.yml) | 9:16, 1080x1920, 30 fps, one-click Shorts | `Short9x16` |

## Engines

| Engine | Use for | Compositions | Skill / rules |
|---|---|---|---|
| Stick3D V10 | stickman stories | `Longform16x9`, `Short9x16` | `CLAUDE.md`, `MASTER-PROMPT.md`, `rules/` |
| Hybrid25D v1 | flat 2D-on-3D family stories | `Hybrid25D16x9` (1920x1080), `Hybrid25D9x16` (1080x1920) | `.claude/skills/hybrid-25d/`, `rules/HYBRID-25D-V1.md` |

## Architecture

```mermaid
flowchart LR
  subgraph LF[render-longform.yml]
    P1[plan<br/>total_frames / chunk_size] --> R1[render x N<br/>chunk-000 ... chunk-014]
    R1 --> M1[merge<br/>stitch + ffprobe]
  end
  subgraph SH[render-short.yml]
    P2[plan<br/>ceil sec x 30, 1-3 even chunks] --> R2[render x 1-3]
    R2 --> M2[merge<br/>copy if 1, else stitch]
  end
  S1[(secret<br/>EPISODE_AUDIO_URL)] -.-> R1
  S2[(secret<br/>SHORT_AUDIO_URL)] -.-> R2
  M1 --> GR1[Release ep01-...-run-N]
  M2 --> GR2[Release short-...-run-N]
```

Each render job: `npm ci` -> Chromium libs -> `npx remotion browser ensure` -> optional audio download -> `remotion render --frames=A-B --gl=swangle --image-format=jpeg --crf=X --enforce-audio-track --for-seamless-aac-concatenation` -> upload one unzipped MP4 artifact (`archive: false`, 1-day retention).
Merge: video is **stream-copied** (no re-encode). Audio is spliced sample-exactly (each chunk trimmed to its own video length, encoded to AAC once), because a plain `-c copy` concat accumulates ~88 ms of AAC padding per chunk. `ffprobe` checks resolution, `30/1`, exact frame count and duration, writes them to the job summary, then publishes a Release and deletes the run's chunk artifacts.

## 30 fps chunk math

| Format | Length | Frames | Chunking | Jobs |
|---|---|---|---|---|
| Long-form 16:9 | 2 min (smoke) | 3,600 | 1,800 / chunk | 2 |
| Long-form 16:9 | 12 min | 21,600 | 1,800 / chunk | 12 |
| Long-form 16:9 | 15 min | 27,000 | 1,800 / chunk | 15 |
| Long-form 16:9 | 20 min | 36,000 | 1,800 / chunk | 20 |
| Short 9:16 | 60 s | 1,800 | 3 even | 600 each |
| Short 9:16 | 47 s | 1,410 | 3 even | 470 each |

Render cost: the episode comps render each WebGL frame exactly once (`<ThreeCanvas frameloop="never">` + `RenderOnFrame`, `engine/src/style/episode.tsx`); R3F's default loop re-rendered ~11x per frame under SwiftShader. Local 4 cores, concurrency 2: long-form 1594 -> 237 ms/frame, Short 1447 -> 229 ms/frame, output bit-identical. Before the fix, GitHub runners measured ~5.0-5.3 s/frame (long-form) and ~3.3-3.6 s/frame (Short), about 3x the local figures. Long-form render jobs allow `timeout-minutes: 360` (GitHub's max). GitHub Free runs 20 jobs at once; more chunks queue, and the matrix hard-caps at 256.

## Inputs

**render-longform.yml**

| Input | Default | Notes |
|---|---|---|
| `composition` | `Longform16x9` | |
| `total_frames` | `3600` | 15 min @ 30 fps = `27000` |
| `chunk_size` | `1800` | 60 s per job |
| `crf` | `22` | raise to `24` if chunks exceed ~450 MB (500 MB artifact cap) |
| `episode_tag` | `ep01-smoke-30fps` | |
| `concurrency` | *(empty)* | Remotion `--concurrency` per job (`1`-`99` or `N%`); empty = Remotion default (50% of vCPUs, best locally) |

**render-short.yml**

| Input | Default | Notes |
|---|---|---|
| `composition` | `Short9x16` | |
| `duration_seconds` | `60` | any positive number; frames = `ceil(sec x 30)` |
| `chunks` | `3` | `1` = single file, no stitching; `2` / `3` = parallel |
| `crf` | `18` | higher quality than long-form |
| `short_tag` | `short01-smoke-30fps` | |

## Audio secrets (never commit MP3s, never pass URLs as inputs)

Workflow inputs are visible in public Actions logs, so audio comes from **repository secrets** (Settings -> Secrets and variables -> Actions):

| Secret | Used only by |
|---|---|
| `EPISODE_AUDIO_URL` | `render-longform.yml` |
| `SHORT_AUDIO_URL` | `render-short.yml` |

Two separate secrets let a long-form episode and a Short render at the same time without overwriting each other's voiceover; the Short workflow never falls back to `EPISODE_AUDIO_URL`. Each render job downloads its URL to `engine/public/audio/episode.mp3` (git-ignored) and fails loudly on an HTTP error, an empty file, or an HTML/JSON error page (mime + MP3 magic-byte check). With no secret set, the render is silent (smoke test) and still carries an audio track.
Both compositions read `staticFile("audio/episode.mp3")` when it exists. Duration priority: `totalFrames` prop (the workflows always pass it) > `audioDurationSec` prop > audio file length > default.

## Visual quality rules

New sets must follow the hard set-quality rules in [`rules/ACTION-LIBRARY.md`](rules/ACTION-LIBRARY.md#v101-set-quality-rules-hard-every-new-set-both-episode-comps-first) (no sphere-stack plants, flat book slabs, cutout doors, floating props or thick black background outlines; procedural geometry + cached painted textures instead of `ModelGLB` in fast `frameloop="never"` scenes). The reusable kit is `engine/src/style/set10.tsx`.

## Delivery

| Workflow | Release tag | Asset |
|---|---|---|
| long-form | `<episode_tag>-run-<run_number>` | `<episode_tag>.mp4` |
| Short | `short-<short_tag>-run-<run_number>` | `<short_tag>.mp4` |

## Local

```bash
cd engine && npm ci
npx remotion compositions --gl=swangle
npx remotion render Short9x16 out/test.mp4 --frames=0-89 --gl=swangle
```

## Asset attribution

Third-party 3D assets live in [`assets/`](assets/) with license, author and source in [`assets/models/CATALOG.json`](assets/models/CATALOG.json) and [`assets/CREDITS.md`](assets/CREDITS.md). Poly Haven assets are CC0. **CC-BY assets** (e.g. *Fairheaven LT '80* by Daniel Zhabotinsky, Sketchfab) require the credit line in the video description whenever they appear. SFX are synthesized locally (`tools/voice/make_sfx.py`); no third-party audio is in the repo.
