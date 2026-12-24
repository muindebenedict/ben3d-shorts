# Study 2: camera work of RicksClips3000 (December 2026)

Only the camera was studied: how it moves, how shots join, when it rests. Built from it: camera flow 3 (`engine/src/hybrid25d/flow3.ts`), rules in `rules/HYBRID-25D-V3.md` section 7.
Learned, never copied: no character, set, logo or shot of the channel is in this repo.

**Source.** `@RicksClips3000`, Shorts only (9:16, 30 fps). 7 Shorts with 6.9 to 36 million views, 429 s, about 12,850 frames, every frame measured with `tools/camera_study.py`, the fast moments looked at frame by frame.
**Limit:** YouTube asked for a sign-in after 7 of 24 downloads. We did not work around that, so this is a sample of seven videos. TOI (study 1) stays the second reference for pacing.
The measuring tool takes the main motion of the picture as the camera. People who fill the picture count into it, so the move and swift shares of the reference are upper limits.

## Theirs, next to ours
| Every number from the same tool | RicksClips3000 | Our "Forbidden to be late", Act 1 |
|---|---|---|
| a new shot every | 4.6 s | 1.9 s |
| hard cuts a minute | 5 | 32 |
| joins that blend while both shots move | 57 in 429 s | 1 in 112 s |
| hard cuts from a still camera to a still camera | 6 of 36 (both sides move in 12, in 10 of these the same way) | 36 of 59 (both sides move in 3) |
| frames: still / drift / move / swift | 6 / 32 / 43 / 19 % | 18 / 57 / 25 / 1 % |
| longest stretch without any camera motion | 1.4 s | 2.4 s |
| swift moves | 124 complete ones, 17 a minute | 5 in 112 s |

still under 0.012, drift under 0.08, move under 0.7, swift from 0.7 picture widths per second, at the edge of the picture.

## What the camera does
1. **It is almost never dead.** Between two big moves it creeps in 1.6 % a second (one calm frame in ten over 9 %, one in ten pulls back by 1.7 % or more) and slides about 1 % of the picture width a second.
2. **Still on purpose.** 22 stops of 0.4 to 1.4 s in 429 s, mostly for a deadpan face, something to read, or the beat after a shock. A stop works because everything around it moves.
3. **A swift move is short and lopsided.** 22 frames (one in ten under 11, one in ten over 39). It is at full speed after 40 % of the time and lands softly. Top speed 1.4 widths a second (one in ten over 3), way 0.56 widths.
   Mean speed over the length of the move, as a share of its top speed: .31 .49 .57 .62 .66 .66 .62 .57 .52 .44 .31.
4. **It carries over the change of shot.** 57 of 93 changes are blends of 10 frames (8 to 13). In 67 % of them the camera is moving before, in 84 % after. The world changes, the motion does not.
5. **Typical moves.** Face to thing and back (15 to 30 frames, past the head as foreground). Whip between two people (13 to 16 frames, 3.6 widths a second). Zoom through (about 35 frames, the same factor every frame, into something dark,
   then 5 to 8 frames of blend into the next world). Pull-back that shows the joke (14 frames). Walk beside a person for 4 s at one framing while posts pass in front.
6. **Smear is light**: on whips and extreme close moves only. Faces that act are always sharp. Captions never move with the camera.

## What we took, and what we left
- Taken: the living camera, the lopsided speed curve, motion carried over cuts, moving blends, zoom through, follow with foreground, stops on purpose.
- Left: 19 % swift frames. They cut five times a minute and show one or two people on a phone. We tell a story with a voice, on a wide screen, with several people and labels: the same amount of speed on top feels like double speed.
- **Corrected after the owner saw the first sample (24 Dec 2026).** It had 7 shots in 10 s, a big move at every cut and whips of 6 widths a second (theirs: 3.6): rushed. Now fluid moves only where the scene changes, in the pause of the voice,
  at 0.6 widths a second; calm shots inside a scene; at most 4 swift moves a minute, for shocks only. What we really take from them is the blend with the motion carried over, not the speed.

| Pattern | In our kit |
|---|---|
| creep in / show more / slide | `live3.push` `live3.reveal` `live3.drift` |
| walk beside | `live3.follow` |
| stop on purpose | `live3.hold` |
| face to thing in one shot | `live3.travel` (slow); `swift3` only for a shock |
| the world changes, the motion does not | `flow3`: `glide` (default) `melt` `motion` `through` `wipe` `bleed`; `whip` `crash` only for a shock |
