# Follow-ups
Open technical questions that are parked, not solved. Delete an entry when it is closed and say how in the commit message.

## 1. `a4_lock_dead`: 3 pixels are not deterministic (open since 22 Dec 2026)
**What.** This Episode 1 comparison still (Act 4, beat `lock_dead`) comes out as one of two images on the cloud machines. They differ by 3 pixels
and one brightness step, on the floor mat lettering: (909,323), (859,328), (600,344) at 960x540. Not visible to a viewer, no character involved.
The published video is a finished file, so it is not affected.

**What we know.**
- The untouched film code (390ecb4) makes both images by itself. Kit 3 code makes the same two and never a third.
- Second image, controlled test of old and new code: film code 11 of 72 renders, kit 3 code 31 of 72. An earlier, smaller test: 6 of 20 each.
- Renders of one run tend to agree with each other, so these counts are weaker evidence than they look.

**What we do not know.** The cause, and whether kit 3 really raises the odds or the samples were just uneven.

**Guard in place.** `tools/stills_recheck.py` accepts only the two exact images recorded in `engine/scripts/h25-ep1-known.json`, with no pixel
tolerance. Any other difference on this still fails the check.

**Next steps, when somebody picks this up.**
1. Settle the odds: old and new code, one still per fresh run, at least 30 runs each, and compare runs instead of single renders.
2. Save the mat's painted canvas next to the still. Canvas differs = text drawing; canvas equal = texture filtering on the GPU side.
3. Fix it in new sets only. Episode 1 must stay as published.
4. If a second still ever shows the same behaviour, do this first: it is then a general fault, not one odd still.

## 2. Still simple after the detail upgrade (PR 10, 22 Dec 2026)
Not faults. Upgrade each one when a script needs it (Just-In-Time Rich Detail Bar, `rules/HYBRID-25D-V3.md` section 1b), then delete its line.
- Trucks and the school bus have real seats, floor and wheel now, but few details; their wheels sit under a plain skirt without arches (city `bus`: upgraded 23 Dec 2026).
- Sets outside the upgraded street and the 8 rooms have not had the extra surface and clutter pass yet.
- The leaf shadows on the street pavement looked slightly blocky in the first second of the HD test clip.

## 3. Surfaces at one height that nobody has seen blink yet (24 Dec 2026)
`node scripts/h25-same-depth.mjs` (from `engine/`) still lists a few pairs. In the Late Police film none of them blinks (hidden, facing away or too far), so they were left alone. Repair a place before a new video shows it from close by:
- `market3_night`: the price boards on the front of the five stalls, two house fronts that overlap by 15 cm.
- `bus_stop3`: two house fronts that overlap by 30 cm (x -11.8 and 2.2), the road next to the kerb.
- `cafe3`: the bottom of the window picture behind its sill.
