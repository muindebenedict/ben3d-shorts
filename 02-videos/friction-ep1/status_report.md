# Friction Ep 1: status report (2026-12-22)
**Finished. No blockers.** `out/full_episode/final/friction-ep1-full.mp4`, copy in `99-exports/friction-ep1-full.mp4`.

- 1,148,900,792 bytes, 16:14.833 (974.833 s), 29,245 frames, 1920x1080, 30 fps, H.264 High 4.0 yuv420p, AAC 48 kHz stereo 254 kbps
- -14.0 LUFS, -1.3 dBTP. Sync offset 0.00 ms at 15 points: start, middle, both sides of all 4 joins, end
- Joined without re-encoding: every video packet matches the five act films
- sha256 80f064ef0ba885399739d9c30800973d55ca4dbe95fbcd7f88358f7e628bd2fa

| act | frames | duration | starts at | source WAV | chunks rendered / reused | film runs | QA |
|---|---|---|---|---|---|---|---|
| 1 | 3,976 | 132.533 s | 0:00.0 | act1_mix.wav | not touched | approved earlier | pass |
| 2 | 7,495 | 249.833 s | 2:12.5 | act2_mix.wav | not touched | approved earlier | pass, 2 old notes |
| 3 | 7,090 | 236.333 s | 6:22.4 | act3_mix.wav | 11 / 5 | 50962221436 (reused from 50947900123) | pass, 4 old notes |
| 4 | 5,623 | 187.433 s | 10:18.7 | act4_mix.wav | 12, then 1 / 11 | 50968927401, patch 50973789994 | pass |
| 5-6 | 5,061 | 168.700 s | 13:26.1 | act5_6_mix.wav | 11, then 3 / 8 | 50971407722, patch 50974371247 | pass |
| Full | 29,245 | 974.833 s | | friction-ep1-full_mix.wav | 0 re-encoded | | pass |

Each film run passed the 29/29 pixel-identical gate on its own commit.

## Bugs caught in the finished films and fixed (episode time)
- Act 4, 13:15.1-13:18.9 (chunk 12): Sam and you vanished while the volcano tipped. Both now stay in the shot.
- Act 6, 15:59-16:05.6 (chunks 10, 11): Sam vanished from beside Mr. Henderson. Sam now stays seated there.
- Act 5, 14:08 (chunk 3): the STATIC panel's labels showed outside the panel for a few frames. Panel and labels now open together.
- Before filming, the stills passes fixed 8 things in Act 4 and 15 in Acts 5-6 (listed in overnight_run_log.md).
- The layout check now also catches Sam vanishing between shots.

## Left as is
- Act 2: 3:39.5 the shove arrow sits above the heads; 3:54.4 the fist is left of the locker handle.
- Act 3: 7:50.8 the GLIDE label is at face height; 7:56 "360" overlaps the POTATO sign; one sign/face overlap in chunk 6; the glider changes position between some shots.
- Acts 5-6: 15:59-16:03 Sam is partly cropped by the left edge while Mr. Henderson clicks his pen.
- The 2:12.5 join: Act 2 fades up from black in under 5 frames, as approved.
- Automatic freeze detection flags 9 quiet holds in Act 1 (0:48.8-2:11.3). Every frame differs, so they are not freezes.

## Not judged by a person yet: please watch and listen
- Joins: 2:12.5, 6:22.4, 10:18.7, 13:26.1
- Act 4 payoff: 13:15-13:23. Act 5-6 climax: 15:17-15:31. Ending: 15:58-16:15
- Comic timing and the feel of the sound effects throughout; these were checked by measurement and stills, not by ear
