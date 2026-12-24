# "In This CITY, It's FORBIDDEN to Be LATE": status

Last checkpoint: 24 Dec 2026. Branch `fix/late-bath-bus` (from main; `feat/forbidden-late` is merged).

| Act | State | Next step |
|---|---|---|
| 1 | APPROVED, `out/forbidden-late/act1/final/act1_v6.mp4` (v3 = steady shadows, v4 = five small fixes, v5 = the bath stays on the pavement, v6 = waving hands) (3360 frames, 112.00 s, -14.0 LUFS, -1.2 dBTP) | none |
| 2 | DONE, `out/forbidden-late/act2/final/act2_v5.mp4` (3366 frames, 112.20 s, 61 shots, 32.6 cuts/min, median 1.80 s, -14.1 LUFS, -1.2 dBTP, all checks 0 findings). Chunks 1, 2, 3, 5, 7, 9, 14, 15, 16 were rendered again, 2 and 3 three times (arm over the head, hand over the eyes, hidden slice, labels on hair, clipped question mark, bedpost over his face) | none |
| 3 | DONE, `out/forbidden-late/act3/final/act3_v3.mp4` (4008 frames, 133.60 s, 69 shots, 31.0 cuts/min, median 1.90 s, -14.1 LUFS, -1.2 dBTP, all checks 0 findings). Chunks 1, 2, 3, 5, 7, 8, 15, 16 were rendered again (ice cream over his eye, sun rays over the hair, friend's phone at the brow, empty snack hand, pale discs on the cinema floor) | none |
| 4 | DONE, `out/forbidden-late/act4/final/act4_v2.mp4` (6116 frames, 203.87 s, 112 shots, 33.0 cuts/min, median 1.78 s, -14.0 LUFS, -1.2 dBTP; checks 0 findings except 2 deliberate close-ups; flicker check 0). Film run 51437168709 (all 16 chunks, after 14 and then 5 chunks were repaired) | none |
| 5 | DONE, `out/forbidden-late/act5/final/act5_v1.mp4` (4011 frames, 133.70 s, 71 shots, 31.9 cuts/min, median 1.87 s, -14.1 LUFS, -1.3 dBTP; checks 0 findings except 4 deliberate close-ups; flicker check 0). Film run 51437169362 (all 16 chunks, after 9 were repaired) | none |

**Shadow fault, found and fixed 24 Dec:** the canvas switched the sun shadows off on every frame, so one of the two render tabs could keep old shadows: the shade flickered on every other frame in 3 shots of Act 1,
6 of Act 2, 1 of Act 3 and 1 of Act 4. All five acts were rendered again with the fix (Acts 1 to 3 with their own approved engine plus only this fix) and compared shot by shot with the old film: only shadows and planned repairs differ.
Runs: Act 1 51437189752, Act 2 51437177886 (also: the bedroom door in five hallway shots), Act 3 51437199747. New files: `act1_v3.mp4`, `act2_v4.mp4`, `act3_v2.mp4`.

**Two surfaces at one height, found and fixed 24 Dec:** a light patch blinked on the living room rug (Acts 3 and 4), foot shadows blinked on it (Act 4), and the wall strip shimmered through closed doors (Acts 2, 3 and 4). Rugs now lie 5 mm high and doors stand
4 mm in front of the strip (`sets/v3/blocks.ts`). Rendered again: Act 2 parts 7 to 15 (run 51448684520), Act 3 parts 1 to 9, 15, 16 (runs 51448706476, 51453853918), Act 4 parts 1 to 9 and 16 (run 51448724729). Old against new: only rugs and doors differ.
Newest runs for a later patch: Act 1 51539675690, Act 2 51448684520, Act 3 51539685734, Act 4 51539697546, Act 5 51539706660. Only the shots named under "Waving hands" were taken from the new runs of Acts 1, 3, 4 and 5: their other parts hold rugs 5 mm and doors 4 mm
from where the film has them, so take whole shots (`late_full.py patch <act>:<first>-<end>:<run>`), never a cut in the middle of a shot.

**Five small fixes in Act 1, asked for by the owner 24 Dec** (parts 3, 6, 7, 13, 14, run 51462400958; every other frame as approved, same sound): no classmate's hand beside Brick's neck (0:17), a second officer helps to set the man in pajamas down (0:41),
the "?" is no longer mirrored on a head that glances back (0:47, `rig2d.ts`), the "x1" label is at least 69 px from the edge (1:26), the shoe marks grow with the calendar up to year 11 (1:31, `home_door3` option `grow`).

**Bath on the bus roof, seen by the owner 24 Dec (0:56 to 0:57):** it was meant as a joke, but the bath stood on the pavement in the shot before, so it looked like a fault. Now it stays where it was, the man waves with the bottle in his hand (new arm preset `hold_wave`)
and the bus leaves behind him. Only part 9 was rendered again (run 51532044386) and put into the full film with `late_full.py patch 1 <act1_v5.mp4>`: 118 new frames (52 of the shot, the rest are the same pictures compressed again), every other frame and the whole sound byte for byte as before.

**Waving hands, asked for by the owner 24 Dec:** the raised hand stood still and the hanging one moved (natural hands wave with the far hand, the engine moved the near one). Now the raised hand swings, the wrist follows, the fingers stay clear of the cheek, and background people wave too
(`waveHand`, `items.tsx`). Corrected in the full film: 0:08, 1:48, 4:57, 5:08, 5:22, 5:23, 5:27, 6:21, 6:53, 8:00, 8:31, 10:17. Taken as whole shots out of runs 51539675690, 51539685734, 51539697546, 51538538362 (kitchen shot before 8:31) and 51539706660: 933 new frames, every other frame
and the whole sound byte for byte as before.

## Full film: DONE
`out/forbidden-late/final/forbidden-late_full_1080p.mp4`: 20,861 frames (3360 + 3366 + 4008 + 6116 + 4011), 695.367 s = 11:35, 832.7 MB (bath and waving hands patched in, all checks repeated), H.264 High 1920x1080 30 fps, AAC 48 kHz stereo 256 kb/s, faststart.
- Every frame is byte for byte the frame of its act; time stamps 33.33 ms apart, first picture at 0.000 s (the first join was 21 ms late: the tool now measures and removes that, and its check fails on it).
- Decoded from start to end: 0 errors, 0 black, 0 frozen. -14.1 LUFS, true peak -1.2 dBTP, 0 clipped. Voice against the original recordings at 30 places: 0.00 ms.
- Seams 1-2, 2-3, 3-4, 4-5: clean cuts, no click (largest jump at a seam 0.0036, usual 0.09 to 0.35), the background runs on.

Older act versions, silent copies, Act 1 test pictures and `full_mix.wav` were deleted on 24 Dec at the owner's wish (disk space). The act films of Acts 2 to 5 were deleted too: from now on patch with `late_full.py patch <act> <new.mp4>`, which needs only the full film and the new act picture. Before a full `late_full.py join` run `late_full.py sound` again; for a patch use `old=<newest act film>` in `late_parts.py join`.

Next: the owner watches the full film.

## Checks at this checkpoint
- Type-check clean. Episode 1 compared with origin/main: 0 of 6,691 drawings differ.
- Seats, feet, blanket, acting, layout, fluid: 0 findings for Acts 3, 4 and 5.
