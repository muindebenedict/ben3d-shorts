# Episode 1 rules: "What If You Could Control Your Friction Every Morning?"

Permanent rules for every act of this episode. Engine: Hybrid25D, `style="v2"`, 16:9 1920x1080, 30 fps, all in code
(no CapCut). `rules/RULES.md` is a different file (Stick3D stickman videos) and does not apply here.

**Later episodes:** keep the voice, physics and check rules below, and build with kit 3 (`rules/HYBRID-25D-V3.md`): faster cuts, more places,
more people, word-timed acting. Episode 1 itself is published and stays frozen: its code paths and stills never change.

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
- **New videos: `tools/score.py`, one low background sound under the whole video plus soft effects** (`rules/HYBRID-25D-V3.md` section 6b). The same sound from start to end: no music per scene,
  no sound per room. Background -25 dB under words, -20 dB in pauses; effects -16 to -28 dB, 3 dB less under words; film -14 LUFS, under -1 dBTP. Never a bare voice with sharp effects
  over dead silence. Silence only on purpose, 0.25-0.6 s before the biggest punchline. `score.py check` must print 0 findings.
- Episode 1 only (the three lines below):
- Stylised, clean, animated effects from `tools/audio_mix.py`; no hyper-real foley. 12-18 dB under the voice, soft fades,
  no clicks. Final muxed video about -14 LUFS.
- Act 6: duck or replace the spoken "Beep" in `audio/06_act5_6_ending.mp3` with `dial_beep`.

## 7. Workflow gates
- Media (`audio/`, `out/`, `*.mp3`, `*.wav`, `*.mp4`, stills) is never committed.
- No commit, push or GitHub Actions render without the owner's approval of the stills and the sound preview.

## 8. Standing visual rules (Acts 3-6 and every later video)
Checked before any still is shown. Items marked (lint) fail `node scripts/h25-layout-check.mjs`; the rest are checked by eye at full size.
- **Prop-anchored pointers (lint):** a callout leader always ends on the target prop's real position, projected from the live 3D scene
  (`on: [actor, "pack" | "shoe_near" | "shoe_far"]`), never on a guessed screen or world point beside something that moves.
  Callout boxes stay clear of bystanders' shoes, so the label can only belong to the hero prop.
- **UI safe margins (lint):** floating dials, badges and gauges keep at least 60 px of air to the frame edge at 1080p. No edge-touching
  circles, no clipped corners.
- **Cutaway force labels (lint):** the same words in every 2D cutaway. `PUSH` / `PULL` = applied force, `GRIP` = resisting friction,
  `GLIDE` = unresisted motion only (20 % grip or less).
- **Ground and tabletop contact shadows:** every prop on a floor, desk or table has a direct contact shadow and no hover gap
  (the Act 1 alarm clock is the reminder).
- **Poster and arrow clearance (lint):** wall posters keep their whole top edge in frame; stacked dotted arrows and their labels keep
  clear vertical space.
- **Continuous micro-motion (drift: lint):** gentle camera drift on holds and close-ups, passerby wipes on motivated transitions, no
  dead-frozen frames. After the render, measure frame-to-frame change over the whole film and look at every quiet stretch.
- **Interactive prop contact and honest physics (contact: lint):** when the narration grabs, pulls or opens a door, handle or object, the
  hand closes on the real handle (a modelled bar or knob, never a flat closed face) and the door or object visibly moves or resists.
  Force arrows start or end at the actual contact point (hand on handle, sole on floor or kick plate), never float above heads.
  Newton's third law is checked against the motion: the reaction arrow points the way the body actually slides.
  Stage it with `node scripts/h25-probe.mjs <beat> <t,...> --pt handle=x,y,z`, which prints hands, soles, pack and head on screen.
- **Natural hands and arms (arms, hands: `h25-shot-check.mjs`), standing rule for every character, still, render and future video:** human hands with real fingers; no fist unless a person
  would really make one; the near hand shows knuckles, its thumb is on the inside; elbows hang, never up behind the head with the fingers in front; people kneel or bend their knees to put heavy
  things down and keep open hands on them. Full wording: `rules/HYBRID-25D-V3.md` section 4.
- **Prop-state and tipped-furniture continuity:** track every worn or dropped prop (backpack) and every tipped piece of furniture (fallen
  chair) through each later shot of the same place until it is picked up or a reset beat puts it back. The pick-up is shown on screen.
  A body sliding under desks or through a doorway needs real clearance: if the rig cannot fit, the lane moves (the aisle in front of the
  desks), it never clips through slabs or legs.
  A big thing never changes its place between two shots without the move being shown, not even as a joke: a bath that stood on the pavement and is on the bus roof in the
  next shot was read as a fault by the owner (24 Dec 2026).
- **Persistent ink and consistent units:** ink already drawn stays on the page through every later writing or pen-slip keyframe, and a
  slip adds its stroke after the old ones. Every line of a notebook or diagram equation carries the same units as its inputs
  (`0.31 - 0.3 = 0.01 N` next to `push = 0.31 N`; `N`, `m/s²`, `kg` written out).
- **Clear dialogue and pointer targeting (bubble: lint):** a speech bubble sits next to its speaker with a short tail, never over a silent
  character standing near the speaker. Callouts into a prop's interior aim at the named empty space or the prop's centre, never at its
  edge, lock or hinge (probe the cavity first).
- **Readable small props and matched pills:** a taped, patched or labelled small prop is high contrast before its callout card appears
  (duct tape = silver gradient, dark ink edge, sheen, crinkles). Paired cutaway name pills share one width and one font size
  (`cutaway` matches them by default; `matchPills: false` only for an already approved shot).
- **Sloped-surface grounding (lint):** on any ramp, stairs or tilted deck the feet, knees, hands and seat follow the surface under them
  (`ground: "<name>"` on the actor, a registered height function for the set). No sole or hip may sink into the slope or hover over it.
  Check the first, middle and last frame of every slope shot with `h25-probe.mjs --world` (it prints the clearance).
- **Never let a hero vanish mid-shot (lint):** a character who is in a shot stays in it, or leaves on a visible beat (hop off, dodge, run
  out of frame). No fade, no jump of position inside a shot, and the next shot picks them up where they went.
- **Prop colour consistency:** a prop has one colour in every shot size, from macro insert to wide (Sam's notebook is green everywhere).
  The hand-held sprite, the 3D prop and the 2D insert share one colour constant.
- **Callout and sign clearance:** labels, arrows, noise arcs and pops never cover a face, a chest, a readable sign or another label.
  Noise arcs radiate into empty space, away from the people beside the source. When the wall is full of signs, put the label on open
  floor or on a tablecloth.
- **Contact and travel proof:** if the narration says something moved, touched, knocked or slid by a distance, the picture shows it: the
  bracket sits on the real travel, both ends move with the prop, and the hit frame has the body part on the object.
- **A loose prop is not a worn prop:** a shoe, bag or hat lying near a character keeps clear space around it, so nobody seems to wear it.
- **Waivers:** an approved shot that predates a lint rule stays pixel-identical and is listed by name in `WAIVE` in
  `engine/scripts/h25-layout-check.mjs`, with the reason. New shots are never waived.

- **Just-In-Time Rich Detail Bar:** only the vehicles and places a script really uses are upgraded, before rendering, and saved back into the kit. Every one of them: sharp worn materials with
  purposeful detail, deep light, crisp contact shadows, three layers, things that belong there, quiet behind talking people. Role things stay with their role (fare meter only in a taxi).
  Full wording: `rules/HYBRID-25D-V3.md` section 1b.
- **No machine acting:** `fluid` on; one or two body parts per stressed word, eyes before the head, one hand before the other, a rest after a line, natural walking speed
  (`K.paceOf`). `node scripts/h25-acting-check.mjs` must print 0 outside the wanted range.

## 9. Pre-approval checklist (Acts 4-6 and later)
Tick every line on full-size stills before a film render, and again on frames taken from the finished MP4.
1. Layout lint: 0 findings, 0 new waivers. 29/29 baseline stills identical on the exact commit that gets filmed.
2. Slopes: soles, seat and hands touch the surface in every slope shot.
3. Nobody vanishes or teleports inside a shot; every exit has a beat.
4. Every recurring prop has its locked colour and state (green notebook, silver tape, neon-red shoes, scuffed bag, WALK mat).
5. No label, arrow, arc or pop over a face, a chest, a sign or another label. All HUD at least 60 px from the edge.
6. Every named touch, knock, distance and stop is visible, with the measure on the real gap.
7. Loose props near feet and hands do not read as worn or held by the wrong person.
   Every hand and arm looks like a normal person's: no fist without a reason, no thumb on the outside of a near hand, no elbow behind the head, a kneel or bent knees for heavy things.
8. Cameras that look back past the action see a finished set (no bare walls, no blank void).
9. Holds drift, passerby wipes only at eye level (never in high-camera shots), no frozen frames.
10. Sound: `score.py check` 0 findings, one even background, no synthetic voices (laughs, cheers, sneezes), final mix -14 LUFS, true peak under -1 dBTP.
