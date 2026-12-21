# Episode 1 rules: "What If You Could Control Your Friction Every Morning?"

Permanent rules for every act of this episode. Engine: Hybrid25D, `style="v2"`, 16:9 1920x1080, 30 fps, all in code
(no CapCut). `rules/RULES.md` is a different file (Stick3D shorts) and does not apply here.

## 1. Voice and point of view
- Second-person present tense ("you"). The protagonist has **no proper name**: not in dialogue, badges, props, file text or
  comments shown on screen. The cast id is `you`.
- One narrator voice for everything. Quoted dialogue stays inline in the narration; no extra voices.
- Mouths move only on short quoted lines (simple open/closed states), never during narration.

## 2. Friction physics (never break these)
- Friction only resists **sliding**. It is never glue and never super-strength.
- The setting covers skin and worn items only. Internal organs are excluded. It locks until the next morning.
- 0 % = no grip. **10 % = slight grip**: you can stand, steer and shove off, but barely brake. Soap on the floor removes
  that last bit of grip. 100 % = normal. 300 % = you can wedge between two walls and climb. 1000 % = soles lock against
  sliding and the body keeps its momentum.
- A worn item snaps back to **100 % the instant it detaches** (the backpack drops and screeches to a stop).
- Momentum is real: a glide slows only a little, and stops come from walls, tables, people or book towers.

## 3. Bodies and contact
- Hands and feet stay attached to their limbs with zero gaps, in every pose and on every frame.
- Feet or a sliding body part touch the ground (with a contact shadow) unless a jump or fall is shown.

## 4. Exact callbacks (same design, same words, every act)
| callback | lock |
|---|---|
| Backpack | brick-heavy, same colour and bulging corners, worn and detached (scuffed) states |
| Sam | silver duct tape |
| Marcus | neon-red sneakers |
| Mr. Henderson | ribbed rubber mat that reads "WALK" |
| Sam's line | "Have you thought this through?" |
| Your answer | "Obviously." |

## 5. Reuse and approval
- Cast, sets and props live in shared module files and are reused across Acts 2-6. Never redraw a one-off copy inside an act.
- One `CharacterSpec` per character for the whole episode. No costume changes unless the story shows one.
- Render each approved act **once** (`act1_final.mp4`, `act2_final.mp4`, ...), then join the finished acts.
- Approved stills are regression baselines. After any shared change, re-render them and compare before going on.
- Default Hybrid25D v1.5 output must stay pixel-identical. Stick3D files and `CLAUDE.md` are off limits without approval.

## 6. Sound
- Stylised, clean, animated effects from `tools/audio_mix.py`; no hyper-real foley. 12-18 dB under the voice, soft fades,
  no clicks. Final muxed video about -14 LUFS.
- Act 6: duck or replace the spoken "Beep" in `audio/06_act5_6_ending.mp3` with `dial_beep`.

## 7. Workflow gates
- Media (`audio/`, `out/`, `*.mp3`, `*.wav`, `*.mp4`, stills) is never committed.
- No commit, push or GitHub Actions render without the owner's approval of the stills and the sound preview.
