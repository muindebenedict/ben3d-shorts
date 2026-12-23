# "In This CITY, It's FORBIDDEN to Be LATE": status

Last checkpoint: 23 Dec 2026. Branch `feat/forbidden-late`.

| Act | State | Next step |
|---|---|---|
| 1 | APPROVED, `out/forbidden-late/act1/final/act1_v2.mp4` (3360 frames, 112.00 s, -14.0 LUFS, -1.2 dBTP) | none |
| 2 | DONE, `out/forbidden-late/act2/final/act2_v3.mp4` (3366 frames, 112.20 s, 61 shots, 32.6 cuts/min, median 1.80 s, -14.1 LUFS, -1.2 dBTP, all checks 0 findings). Chunks 1, 2, 3, 5, 7, 9, 14, 15, 16 were rendered again, 2 and 3 three times (arm over the head, hand over the eyes, hidden slice, labels on hair, clipped question mark, bedpost over his face) | none |
| 3 | DONE, `out/forbidden-late/act3/final/act3_v1.mp4` (4008 frames, 133.60 s, 69 shots, 31.0 cuts/min, median 1.90 s, -14.1 LUFS, -1.2 dBTP, all checks 0 findings). Chunks 1, 2, 3, 5, 7, 8, 15, 16 were rendered again (ice cream over his eye, sun rays over the hair, friend's phone at the brow, empty snack hand, pale discs on the cinema floor) | none |
| 4 | Sound done (-14.0 LUFS, -1.2 dBTP). Checks done (112 shots, 33.0 cuts/min, median 1.78 s; 2 deliberate findings). Film run 51402894020 reviewed; patch run 51426296962 (tag late-film-a4-2) renders 14 of 16 chunks | review the changed parts, `tools/late_parts.py join`, mux |
| 5 | Sound done (-14.1 LUFS, -1.2 dBTP). Checks done (71 shots, 31.9 cuts/min, median 1.87 s; 4 deliberate findings). Film run 51425771259 (tag late-film-a5-1) | review the strips, repair, join, mux |

Then: `tools/late_full.py` (sound track already tested: background runs through all four seams), recheck, final report.

## Checks at this checkpoint
- Type-check clean. Episode 1 compared with origin/main: 0 of 6,691 drawings differ.
- Seats, feet, blanket, acting, layout, fluid: 0 findings for Acts 3, 4 and 5.
