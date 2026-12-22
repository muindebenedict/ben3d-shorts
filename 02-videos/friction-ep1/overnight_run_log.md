# Overnight run log: friction-ep1 (Act 3 patch -> Act 4 -> Act 5-6 -> full episode)
Branch feat/hybrid-25d-v2. All rendering on GitHub Actions. Times are local.

| time | phase | what | result |
|---|---|---|---|
| 2026-12-22 05:58 | 1 | Run started from commit 86f796c. v1 Act 3 backed up to out/act3/backups/act3_final_v1_backup.mp4 (sha256 85f94f71..., identical to the v1 final) | done |
| 2026-12-22 05:58 | 1 | Shared code for the Act 3 fixes written (slope grounding, bucket knock, plume, green notebook, measure bracket), type-check clean; shot edits in progress | in progress |
| 2026-12-22 06:08 | 1 | Fix pass 1 committed e49d644; layout + slope lint clean (84 beats, 0 findings); stills tags stills-h25-qf-a3-1 (fix moments) and stills-h25-a3-fix1 (full + 29/29 + untouched-shot regression) pushed | running |
| 2026-12-22 06:20 | 1 Act 3 | stills cycle 1 reviewed (58 moments, run 50960309935, commit e49d644) | 2 bugs found: freshman's HEAD went through the bucket on the knock (03:02.8); SAM'S DISPLAY box covered the crater (03:51) |
| 2026-12-22 06:20 | 1 Act 3 | stills cycle 2 (run 50961772558, commit 23e2f30) | PASS: elbow leads with the head leaning away, callout on open floor |
| 2026-12-22 06:20 | 1 Act 3 | film run 50962221436 started (tag film-a3-1, commit 23e2f30) | 11 chunks rendered (2 3 4 9-16), 5 reused (1 5 6 7 8) from run 50947900123; 29/29 gate runs first on this commit |
| 2026-12-22 06:25 | 1 Act 3 | regression reports read (run 50960310555, commit e49d644) | PASS: 15/15 v1.5, 14/14 Act 1, 29/29 untouched Act 3 shots, all pixel-identical (max delta 0) |
| 2026-12-22 06:45 | 2 Act 4 | code committed 266b479: 76 beats, 5,623 frames, 89 cues; layout lint 0 findings; wireframe storyboard reviewed (10 framing fixes before any render) | stills cycle 1 pushed (tag stills-h25-a4-1, full + 29/29) |
| 2026-12-22 06:54 | 1 Act 3 | film run 50962221436 finished (commit 23e2f30) | gate PASS 15/15 + 14/14 on that commit; 11 chunks rendered, 5 reused bit for bit; all joins ok; 0 repeated frames; checksum 9b534637... matches after download |
| 2026-12-22 06:54 | 1 Act 3 | mux + QA of out/act3/final/act3_final.mp4 | PASS: 7,090 frames, 276,283,947 B, video 236.333 s, audio 236.299 s, -14.0 LUFS / -1.3 dBTP, 0 black, 0 freeze, sync 0.00 ms at 6 points; every fix moment checked in the MP4 (34 frames) |
| 2026-12-22 07:06 | 2 Act 4 | stills cycle 1 (run 50965877679, commit 266b479): 76 shots + 46 heroes viewed, 29/29 identical | 8 fixes: wedge shoe looked worn by the judge, squeak arcs over faces, 5 labels on signs, foam blob on Sam's eye, bare front gym wall in 2 shots |
| 2026-12-22 07:06 | 2 Act 4 | stills cycle 2 (run 50968132298, commit 94f4421): 20 fix moments viewed | PASS |
| 2026-12-22 07:06 | 2 Act 4 | out/act4/audio/act4_mix.wav locked: 187.402 s, 89 cues, -14.0 LUFS / -1.3 dBTP | done |
| 2026-12-22 07:06 | 2 Act 4 | film run 50968927401 started (tag film-a4-1, commit da377c8), 12 chunks of 468-469 frames, 29/29 gate first | running |
| 2026-12-22 07:06 | 3 Act 5-6 | code: 58 beats, 5,061 frames, 65 cues, layout lint 0 findings; stills cycle 1 run 50968140753 (commit 94f4421) | running |
| 2026-12-22 07:06 | 3 Act 5-6 | out/act5_6/audio/act5_6_mix.wav: 168.673 s, spoken BEEP (1:52.66-1:53.00) replaced by dial_beep, -14.0 LUFS / -1.3 dBTP | done |
| 2026-12-22 07:13 | 3 Act 5-6 | stills cycle 1 (run 50968140753): 29/29 identical, 58 shots + 56 heroes viewed | 15 fixes: feet sunk in the street (Saturday), lying body cut by the floor, Sam covering your face in the pull, cups through the winners' legs, mosquito hidden behind the dial, STRONG off its panel, labels over chest / podium / hair, judge hidden behind Sam, arm not linked |
| 2026-12-22 07:18 | 3 Act 5-6 | stills cycle 2 (run 50970086823): 34 fix moments viewed, 12 of 15 fixes confirmed | 3 small ones left: sparkle on Sam's eye, linked arm hidden, elbow 2 cm under the floor; cycle 3 started |
| 2026-12-22 07:22 | 3 Act 5-6 | stills cycle 3 (run 50970784934): 10 moments viewed; linked arm, lying pose and pull PASS; ribbon sparkle moved down off the face by a data change | PASS |
| 2026-12-22 07:22 | 2 Act 4 | film run 50968927401: gate 15/15 + 14/14 on da377c8 PASS, 12 chunks rendering | running |
| 2026-12-22 07:22 | 3 Act 5-6 | film run 50971407722 started (tag film-a5-1, commit 19a2163), 11 chunks of 460-461 frames, 29/29 gate first | running |
| 2026-12-22 07:38 | 2 Act 4 | film run 50968927401 PASS: 5,623 frames, 12/12 joins ok, 0 black, 0 freeze, 0 repeated, sha df89d7e7 matches, sync 0.00 ms x6, -14.0 LUFS / -1.4 dBTP | 1 bug seen on 187 one-second frames + 16 full frames: Sam and you missing in the tipping shot (2:56.4-3:00.2) |
| 2026-12-22 07:38 | 2 Act 4 | patch cycle 1: run 50973789994 (tag film-a4-2), chunk 12 only, 11 chunks reused | running |
| 2026-12-22 07:42 | 3 Act 5-6 | film run 50971407722 PASS: gate 29/29, 5,061 frames, 11/11 joins ok, 0 black, 0 freeze, 0 repeated, sha 05384934 matches, sync 0.00 ms x6, -14.0 LUFS / -1.2 dBTP | 169 one-second frames viewed: Sam missing at 2:33-2:40, STATIC labels outside their panel for a few frames at 0:42 |
| 2026-12-22 07:42 | 3 Act 5-6 | patch cycle 1: run 50974371247 (tag film-a5-2), chunks 3, 10, 11, 8 chunks reused | running |
| 2026-12-22 08:00 | 2 Act 4 | patch run 50973789994 (15288e9) PASS: gate 29/29, chunk 12 new, 11 chunks 0 frames different, 12/12 joins, sha 0b8cfc6f matches. act4_final.mp4 277,590,486 B, 5,623 fr, 187.433 s, sync 0.00 ms x5, -14.0 LUFS / -1.4 dBTP, 0 black, 0 freeze | **PHASE 2 DONE** |
| 2026-12-22 08:01 | 4 Stitch | all 5 silent films share one encoder header (d71cacc5): lossless copy is safe. friction-ep1-full_mix.wav 974.833 s = 46,792,000 samples, -14.0 LUFS / -1.3 dBTP, act pads 14.1/24.3/34.1/30.9/27.3 ms | audio PASS |
| 2026-12-22 08:03 | 3 Act 5-6 | patch run 50974371247 (8042436) PASS: gate 29/29, chunks 3/10/11 new, 8 chunks 0 frames different, 11/11 joins, sha 6a67f113 matches. act5_6_final.mp4 168,044,636 B, 5,061 fr, 168.700 s, sync 0.00 ms x6, -14.0 LUFS / -1.2 dBTP, 0 black, 0 freeze; 24 full frames viewed incl. climax and ending | **PHASE 3 DONE** |
| 2026-12-22 08:10 | 4 Stitch | friction-ep1-full.mp4: lossless copy, 29,245 frames = exact sum, 974.833 s, 1,148,900,792 B, sha 80f064ef, AAC 48 kHz stereo 254 kbps, -14.0 LUFS / -1.3 dBTP | **PHASE 4 DONE** |
| 2026-12-22 08:10 | 5 Full QA | all 29,245 video packets identical to the five act films; sync 0.00 ms at 15 points (start, middle, both sides of all 4 joins, end); joins silent (biggest step 0.0001); 0 black segments; 9 quiet holds flagged by freezedetect, all in approved Act 1 (0:48.8-2:11.3), every frame differs, not freezes; joins +-5 frames and 122-frame contact sheet viewed; 0 fixes needed | **PHASE 5 DONE** |
| 2026-12-22 08:10 | 5 Full QA | protected files rechecked by sha256: act1_final, 99-exports act1, act2_final, act1/2/3 mixes all unchanged; 99-exports/friction-ep1-full.mp4 = final | PASS |
| 2026-12-22 08:10 | 6 Push | status report, handover, index, log copy committed on feat/hybrid-25d-v2 (no merge, no release) | done |
| 2026-12-22 10:47 | Patch 2, Act 2 | film run 50999518140 (tag film-a2-1, fd731b8) PASS: gate 29/29, chunks 6, 7 new, 14 chunks 0 frames different, sha ddc0fb63 matches. act2_final.mp4 7,495 fr, sync 0.00 ms x5, -14.0 LUFS / -1.3 dBTP, 0 black, 0 freeze | PASS |
| 2026-12-22 10:47 | Patch 2, Act 3 | film run 50999104651 (tag film-a3-2, fd731b8) PASS: gate 29/29, 15 chunks new, chunk 2 0 frames different, sha 9e4004b6 matches. act3_final.mp4 7,090 fr, sync 0.00 ms x5, -14.0 LUFS / -1.3 dBTP, 0 black, 0 freeze | PASS |
| 2026-12-22 10:50 | Patch 2, Act 5-6 | film run 51001059659 (tag film-a5-3, dbaaae3) PASS: gate 29/29, chunks 10, 11 new, 9 chunks 0 frames different, sha 98c93a56 matches. act5_6_final.mp4 5,061 fr, sync 0.00 ms x6, -14.0 LUFS / -1.2 dBTP | PASS |
| 2026-12-22 10:58 | Patch 2, full episode | rebuilt: 29,245 packets identical to the five act films, mix identical to the first build (8aeae908), 1,150,629,868 B, sha c62ca4b5, sync 0.00 ms x15, 0 black, 0 freeze (1.5 s+); 99-exports copy replaced | PASS |
