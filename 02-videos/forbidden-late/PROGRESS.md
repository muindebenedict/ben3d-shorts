# "In This CITY, It's FORBIDDEN to Be LATE": status

Last checkpoint: 23 Dec 2026. Branch `feat/forbidden-late`.

| Act | State | Next step |
|---|---|---|
| 1 | APPROVED, `out/forbidden-late/act1/final/act1_v2.mp4` (3360 frames, 112.00 s, -14.0 LUFS, -1.2 dBTP) | none |
| 2 | DONE, `out/forbidden-late/act2/final/act2_v3.mp4` (3366 frames, 112.20 s, 61 shots, 32.6 cuts/min, median 1.80 s, -14.1 LUFS, -1.2 dBTP, all checks 0 findings). Chunks 1, 2, 3, 5, 7, 9, 14, 15, 16 were rendered again, 2 and 3 three times (arm over the head, hand over the eyes, hidden slice, labels on hair, clipped question mark, bedpost over his face) | none |
| 3 | Film run 51392105092 verified: 4008 frames, checksum ok, no black or frozen frames. Sound done (69 shots, 31.0 cuts/min, median 1.90 s, -14.1 LUFS, -1.3 dBTP) | repair the blemishes below, re-render only those chunks, mux |
| 4 | Sound done (-14.0 LUFS, -1.2 dBTP). Film run 51402894020 was started BEFORE the slower walks and the platform clock repair | run the checks again, push tag late-review-a4-51402894020, review strips, re-render changed chunks |
| 5 | Picture repairs coded, NOT yet seen as pictures. Sound has 1 finding | new stills, checks, film, third silence, mux |

Then: join all five acts, recheck the full video, final report.

## Act 3: found in the 8-moment check, not repaired yet
- ice (54.2-54.6 s): the ice cream sits over his eye instead of his mouth
- sun (20.5-21.2 s): the light rays lie over his hair and make it look see-through
- on_time (35.5-36.9 s): the friend's phone is at his brow, not at his ear
- chips, except, eat_chip, see_all: his hand comes up without a chip in it
- sunday (59.9-62.9 s): two pale discs on the cinema floor, check what they are

## Act 4: chunks to render again
night, corner3, gran, bridge, trip, feet (walk speed); at445, gives15, dream, empty445 (platform clock).

## Act 5: repaired in code, look at these first
Clock hands, Nora's hands on the panel, arms in the hug, door hole shows the room or hall behind it, Brick under his blanket (mode "big", cast brick_bed),
houses, t759, own_feet, wheres_bed, bean_door, ten, you_were_late (Mrs. Lopez moved left).
Shot check: 71 shots, 31.9 cuts/min, median 1.87 s, 4 findings (the deliberate foot close-ups). Third silence in tools/late_cues.py: move 131.20 to about (131.37, 0.22).

## Checks at this checkpoint
- Type-check: clean
- Episode 1 compared with origin/main: act 1: Episode 1 act 1 against origin/main (c9f4808): 48 beats, 805 drawings compared, 0 different, eb9897a6e7; act 2: Episode 1 act 2 against origin/main (c9f4808): 92 beats, 1557 drawings compared, 0 different, 7b9e192970; act 3: Episode 1 act 3 against origin/main (c9f4808): 84 beats, 1686 drawings compared, 0 different, c67d7f3af6; act 4: Episode 1 act 4 against origin/main (c9f4808): 76 beats, 1382 drawings compared, 0 different, 91c9a47525; act 5: Episode 1 act 5 against origin/main (c9f4808): 58 beats, 1261 drawings compared, 0 different, 80c55c6bfe;
- Blanket check: 0 findings. The other checks were not run again after the last Act 5 edits.
