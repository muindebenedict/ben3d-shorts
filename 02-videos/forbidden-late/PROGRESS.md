# "In This CITY, It's FORBIDDEN to Be LATE": status

Last checkpoint: 24 Dec 2026. Branch `feat/forbidden-late`.

| Act | State | Next step |
|---|---|---|
| 1 | APPROVED, `out/forbidden-late/act1/final/act1_v2.mp4` (3360 frames, 112.00 s, -14.0 LUFS, -1.2 dBTP) | none |
| 2 | DONE, `out/forbidden-late/act2/final/act2_v3.mp4` (3366 frames, 112.20 s, 61 shots, 32.6 cuts/min, median 1.80 s, -14.1 LUFS, -1.2 dBTP, all checks 0 findings). Chunks 1, 2, 3, 5, 7, 9, 14, 15, 16 were rendered again, 2 and 3 three times (arm over the head, hand over the eyes, hidden slice, labels on hair, clipped question mark, bedpost over his face) | none |
| 3 | DONE, `out/forbidden-late/act3/final/act3_v1.mp4` (4008 frames, 133.60 s, 69 shots, 31.0 cuts/min, median 1.90 s, -14.1 LUFS, -1.2 dBTP, all checks 0 findings). Chunks 1, 2, 3, 5, 7, 8, 15, 16 were rendered again (ice cream over his eye, sun rays over the hair, friend's phone at the brow, empty snack hand, pale discs on the cinema floor) | none |
| 4 | DONE, `out/forbidden-late/act4/final/act4_v1.mp4` (6116 frames, 203.87 s, 112 shots, 33.0 cuts/min, median 1.78 s, -14.0 LUFS, -1.2 dBTP; checks 0 findings except 2 deliberate close-ups; flicker check 0). Film run 51437168709 (all 16 chunks, after 14 and then 5 chunks were repaired) | none |
| 5 | DONE, `out/forbidden-late/act5/final/act5_v1.mp4` (4011 frames, 133.70 s, 71 shots, 31.9 cuts/min, median 1.87 s, -14.1 LUFS, -1.3 dBTP; checks 0 findings except 4 deliberate close-ups; flicker check 0). Film run 51437169362 (all 16 chunks, after 9 were repaired) | none |

**Shadow fault, found and fixed 24 Dec:** the canvas switched the sun shadows off on every frame, so one of the two render tabs could keep old shadows: the shade flickered on every other frame in 3 shots of Act 1,
6 of Act 2, 1 of Act 3 and 1 of Act 4. All five acts were rendered again with the fix (Acts 1 to 3 with their own approved engine plus only this fix) and compared shot by shot with the old film: only shadows and planned repairs differ.
Runs: Act 1 51437189752, Act 2 51437177886 (also: the bedroom door in five hallway shots), Act 3 51437199747. New files: `act1_v3.mp4`, `act2_v4.mp4`, `act3_v2.mp4`.

Then: `tools/late_full.py` (sound track already tested: background runs through all four seams), recheck, final report.

## Checks at this checkpoint
- Type-check clean. Episode 1 compared with origin/main: 0 of 6,691 drawings differ.
- Seats, feet, blanket, acting, layout, fluid: 0 findings for Acts 3, 4 and 5.
