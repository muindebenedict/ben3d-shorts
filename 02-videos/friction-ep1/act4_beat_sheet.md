# Act 4 beat sheet: the runaway volcano

Audio `audio/05_act4_climax.mp3`, 187.40 s, 5,623 frames at 30 fps. Source of truth: `engine/src/episodes/friction/act4.ts` (this table is exported from it). No act-specific images were found in `refs/`.

**Carried over from Act 3's last frame ("Behind you!")**
- Volcano: Devon's cart, foam erupting, taped-on crater, dented rim. It rolls on the flat court now, tail to the left of the screen.
- Floor: the pink soap flood runs along the aisle; past x = -1 the tile is dry (this is what "into the dry lane" means).
- You: dial at 10 %, yellow hoodie, forehead mark from Act 2, no backpack. The bag was under Sam's table at the end of Act 3, so Sam throws it back to you in `pack_toss` before you fling it.
- Sam: tired eyes, duct tape. Her booth (green cloth, glider ramp, duct-taped thermos) has been dragged down the court; it is an item in this act, never part of the set.
- Marcus: neon-red sneakers from Act 2. From 02:19.5 on he is in socks, for good.

**The one route**: everything that rides with the cart reads the same path (`routeAt`): straight lane z 1.2, a 2.5 m left turn that clears Sam's table by 0.150 m (six inches, measured), then a straight run to the ribbed WALK mat by the EXIT doors. The wheels lock with the front caster 0.152 m from the judge's toes.

**Physics shown, not told**: hand on steel at 10 % slides / bent elbow in a loop holds (`pure_geometry`); tail right = nose left (`top_view`); 3.5 m of mat against 6 m of stopping distance (`wont_stop`); the bag is 10 % on your back and 100 % the instant it leaves it (`snap_100`); Marcus's soles were never covered by the dial (`never_wore_them`).

**Rules that shaped the staging**: no hero vanishes between shots (lint `vanish`), callouts stay off faces, signs and shoes, passerby wipes only in low-camera shots (`lunge`, `grab_tape`, `the_mat`, `spot_marcus`), no synthetic voices or crowd noises.


| # | in | len | shot | set | on screen | narrator | sfx |
|---|---|---|---|---|---|---|---|
| 1 | 00:00.0 | 2.4 | chaos | gym_finale | you, crowd, cart, flood | Gym A turns into total chaos, | caster_roll |
| 2 | 00:02.4 | 1.7 | pack_toss | gym_finale | sam, you, crowd, booth, flood, pack, callout | and suddenly, you're right back | whoosh_fast, impact_thud |
| 3 | 00:04.1 | 1.8 | opening_shot | gym_a | you, crowd, suds, streaks | inside the opening shot. | slide_sweep |
| 4 | 00:05.9 | 1.4 | sideways | gym_finale | you, crowd, cart, flood, streaks | You're skating sideways across |  |
| 5 | 00:07.3 | 1.6 | soap_slick | gym_finale | you, flood, suds, streaks | soap-slick linoleum while | foam_bubble |
| 6 | 00:08.9 | 2.1 | barrels | gym_finale | you, crowd, cart, flood | a six -foot volcano barrels downhill | caster_roll |
| 7 | 00:11.0 | 1.8 | right_behind_you | gym_finale | you, crowd, cart | straight behind you. |  |
| 8 | 00:12.8 | 1.8 | lunge | gym_a | you, crowd, suds | You lunge for a folding table. | impact_thud |
| 9 | 00:14.6 | 2.5 | skid_off | gym_a | you, crowd, vectors | Your damp fingers skid right off the edge. | sneaker_chirp |
| 10 | 00:17.1 | 2.3 | try_again | gym_finale | you, crowd, cart, flood, pop | Try again. | whoosh_fast |
| 11 | 00:19.4 | 1.1 | students_scatter | gym_finale | you, crowd, cart | Students scatter. | footsteps |
| 12 | 00:20.5 | 1.9 | judges_dive | gym_finale | judge_head, judge_2, judge_3, crowd | Judges dive behind their clipboards. | whoosh_fast, impact_thud |
| 13 | 00:22.4 | 1.2 | devon_drops | gym_finale | devon, crowd, laptop_drop, burst | Devon drops his laptop and | plastic_knock |
| 14 | 00:23.6 | 1.3 | devon_runs | gym_finale | devon, crowd, cart, streaks, callout | runs faster than the volcano. | footsteps |
| 15 | 00:24.8 | 4.6 | ahead | gym_finale | you, crowd, cart, booth, flood, callout | Ahead of the runaway cart sits Sam's fragile cardboard ramp, and | caster_roll |
| 16 | 00:29.4 | 3.4 | in_line | gym_finale | judge_head, judge_2, booth, crowd, callout | right behind it, the head judge and the trophy podium. |  |
| 17 | 00:32.8 | 1.9 | four_seconds | gym_finale | you, crowd, cart, pop | You have maybe four seconds before everything | click_soft, click_soft, click_soft |
| 18 | 00:34.7 | 3.0 | all_she_built | gym_finale | cart, booth, crowd, callout | Sam built until 2 .14 a .m. | wood_creak |
| 19 | 00:37.7 | 1.8 | red_soup | gym_finale | booth, red_pool, pour, thought, pop | turns into red soup. | slosh |
| 20 | 00:39.5 | 2.4 | grab_tape | gym_finale | sam, crowd, booth | Then Sam grabs her roll of silver duct tape and | cloth_rustle, ding |
| 21 | 00:41.9 | 0.8 | lock_eyes_sam | gym_finale | sam, crowd, booth | locks eyes with | whoosh_fast |
| 22 | 00:42.6 | 0.8 | lock_eyes_you | gym_finale | you, crowd, cart | you. | whoosh_fast |
| 23 | 00:43.4 | 1.6 | thought_through | gym_finale | sam, crowd, booth, bubble | Have you thought this through? |  |
| 24 | 00:45.1 | 3.0 | the_truth | gym_finale | you, crowd, cart | For the first time all day, you tell the truth. |  |
| 25 | 00:48.1 | 0.9 | no | gym_finale | you, crowd, cart, bubble | No. | click_soft |
| 26 | 00:48.9 | 1.2 | turn_it_left | gym_finale | you, crowd, cart, bubble | Help me turn it left, |  |
| 27 | 00:50.1 | 1.4 | exit_mat | gym_finale_open | crowd, callout | toward the exit mat. | whoosh_fast |
| 28 | 00:51.5 | 1.1 | sam_goes | gym_finale | sam, crowd, booth, streaks | Sam doesn't hesitate. | footsteps |
| 29 | 00:52.6 | 2.7 | alongside | gym_finale | sam, you, crowd, cart, flood, callout | Running alongside the dry edge of the aisle, | footsteps |
| 30 | 00:55.3 | 4.1 | slap_twice | gym_finale | sam, you, cart, crowd, pop | she slaps silver duct tape twice around the cart's rolling steel side handle and | tape_rip, tape_rip |
| 31 | 00:59.4 | 2.7 | loop_out | gym_finale | sam, cart, crowd, pop | snaps out a thick reinforced loop. | whoosh_fast |
| 32 | 01:02.1 | 3.3 | cant_grip | gym_finale | you, crowd, cart, dial | You can't grip steel at 10 percent, so you don't. | sneaker_chirp |
| 33 | 01:05.3 | 2.9 | hook_in | gym_finale | you, crowd, cart | You hook your bent elbow straight inside the loop, | cloth_rustle |
| 34 | 01:08.3 | 2.7 | pure_geometry | insert | elbowloop | pure geometry, zero grip needed. | whoosh_fast, ding |
| 35 | 01:11.0 | 2.4 | arm_taut | gym_finale | you, crowd, cart, flood, burst, streaks | The cart's weight snaps your arm taut, | tape_rip, slide_sweep |
| 36 | 01:13.4 | 3.6 | sling | gym_finale | you, crowd, cart, flood, callout | slinging you cleanly out of the pink soap trail and into the dry lane, | slide_sweep |
| 37 | 01:17.0 | 2.0 | to_the_mat | gym_finale | you, crowd, cart, booth, callout | heading straight for Mr. Henderson's giant | caster_roll |
| 38 | 01:19.0 | 3.6 | the_mat | gym_finale_open | devon, judge_head, crowd, callout | ribbed rubber walk mat by the gym A double doors. |  |
| 39 | 01:22.6 | 2.8 | dig_in | gym_finale | you, crowd, cart, booth | You dig in, leaning every ounce of your body weight | sneaker_squeal, metal_groan |
| 40 | 01:25.4 | 1.8 | top_view | insert | topview | sideways against the frame. | whoosh_fast |
| 41 | 01:27.2 | 2.1 | casters | gym_finale | crowd, cart, pop | The casters screech, wobble, | rubber_screech, metal_rattle |
| 42 | 01:29.4 | 1.6 | veer_left | gym_finale | you, crowd, cart, booth, streaks | and veer hard left, missing | caster_roll |
| 43 | 01:31.0 | 2.1 | six_inches | gym_finale | you, cart, booth, crowd, measure | Sam's table by six inches, | whoosh_soft |
| 44 | 01:33.1 | 2.2 | too_fast | gym_finale | you, crowd, cart, booth, streaks | still moving way too fast. | caster_roll |
| 45 | 01:35.2 | 3.2 | wont_stop | insert | stopbars | The rubber mat alone won't stop a rolling tower in time. | whoosh_fast, plastic_knock |
| 46 | 01:38.5 | 2.5 | remember | hallway | pack, scrape, thought, pop | Then you remember this morning's hallway corner. | backpack_screech |
| 47 | 01:41.0 | 3.1 | wrench_out | gym_finale_open | you, crowd, cart, burst, streaks | Mid -slide, you wrench both arms out of your straps and | tape_rip, cloth_rustle |
| 48 | 01:44.1 | 2.7 | fling_it | gym_finale_open | you, crowd, cart, pack, streaks | fling your brick heavy backpack across the dry tile | whoosh_fast |
| 49 | 01:46.8 | 2.0 | across_the_tile | gym_finale_open | you, crowd, cart, pack | directly in front of the cart's path. | whoosh_soft |
| 50 | 01:48.8 | 3.6 | millisecond | gym_finale_open | you, crowd, pack, dial | The exact millisecond it leaves your body, it snaps back | whoosh_soft, dial_beep |
| 51 | 01:52.4 | 2.2 | snap_100 | insert | cutaway | to 100 percent friction, | whoosh_fast |
| 52 | 01:54.5 | 3.0 | dropped_anchor | gym_finale_open | crowd, pack, scrape, burst, pop | hitting the floor with a brutal screech like a dropped anchor | impact_thud, backpack_screech |
| 53 | 01:57.6 | 2.5 | edge_of_mat | gym_finale_open | crowd, pack, scrape, callout | right against the edge of the rubber mat. |  |
| 54 | 02:00.1 | 3.2 | ram | gym_finale_open | you, judge_head, crowd, cart, pack, scrape, burst | The front casters ram the backpack, slowing fast, | caster_roll, impact_thud, metal_rattle |
| 55 | 02:03.3 | 4.7 | inch_by_inch | gym_finale_open | judge_head, cart, pack, crowd, callout | pushing the heavy bag inch by inch toward the head judge's polished shoes. | rubber_screech, rubber_screech, rubber_screech |
| 56 | 02:07.9 | 1.1 | not_enough | gym_finale_open | you, crowd, cart | Not enough. |  |
| 57 | 02:09.1 | 2.6 | spot_marcus | gym_finale_open | marcus, crowd | You spot Marcus frozen beside the bleachers, | whoosh_fast |
| 58 | 02:11.7 | 3.1 | neon_soles | gym_finale_open | marcus, crowd, callout | blinking down at his blinding neon red soles. | ding |
| 59 | 02:14.7 | 1.8 | marcus_shoes | gym_finale_open | you, crowd, cart, bubble | Marcus, shoes! |  |
| 60 | 02:16.6 | 2.2 | no_why | gym_finale_open | marcus, crowd | Marcus doesn't even ask why. |  |
| 61 | 02:18.8 | 3.0 | kicks_off | gym_finale_open | marcus, crowd, neon_shoe | He kicks both sneakers off instantly, scoops them up, | whoosh_fast, plastic_knock, sneaker_chirp |
| 62 | 02:21.8 | 3.1 | fires_low | gym_finale_open | marcus, sam, crowd, cart, neon_shoe | and fires them low across the dry floor to Sam. | whoosh_fast, slide_sweep |
| 63 | 02:24.9 | 3.7 | never_wore_them | insert | cutaway | You never wore them, so they're pure 100 percent grip. | whoosh_fast, ding |
| 64 | 02:28.5 | 2.2 | one_knee | gym_finale_open | sam, judge_head, crowd, cart, pack, neon_shoe, streaks | Sam slides down onto one knee and jams | slide_sweep |
| 65 | 02:30.7 | 4.7 | jam_them_in | gym_finale_open | sam, judge_head, cart, pack, neon_shoe, crowd, burst, callout | both neon red rubber wedges squarely beneath the rolling front casters | impact_thud, impact_thud |
| 66 | 02:35.4 | 3.1 | climbs_the_mat | gym_finale_open | sam, judge_head, devon, cart, pack, neon_shoe, crowd | right as the cart climbs onto the ribbed mat. | metal_rattle, impact_thud |
| 67 | 02:38.5 | 3.1 | squeak | gym_finale_open | sam, judge_head, devon, you, marcus, crowd, cart, pack, neon_shoe, smoke, waves, pop | A deafening squeak rips through the entire gym, | mega_squeak |
| 68 | 02:41.6 | 2.3 | scoreboard | gym_finale_open | crowd, scoreboard, waves | loud enough to rattle the scoreboard. The | metal_rattle |
| 69 | 02:43.9 | 2.7 | lock_dead | gym_finale_open | judge_head, cart, pack, neon_shoe, smoke, crowd, pop | steel wheels lock dead, | impact_thud |
| 70 | 02:46.6 | 2.8 | judges_toes | gym_finale_open | judge_head, cart, pack, neon_shoe, smoke, measure | six inches from the judge's toes, | click_soft |
| 71 | 02:49.4 | 1.5 | silence | gym_finale_open | sam, judge_head, devon, you, marcus, crowd, cart, pack, neon_shoe | silence, one |  |
| 72 | 02:50.9 | 2.5 | one_creak | gym_finale_open | sam, judge_head, devon, you, crowd, cart, pack, neon_shoe | slow wobbling creak. | wood_creak |
| 73 | 02:53.4 | 3.0 | momentum_wins | gym_finale_open | crowd, cart, pack, neon_shoe | Then the momentum wins at the top of the crater, and | foam_bubble |
| 74 | 02:56.4 | 3.8 | tips_forward | gym_finale_open | devon, judge_head, sam, you, crowd, cart, pack, neon_shoe, pour | the final gallon of bright red foam tips cleanly forward, | foam_burst |
| 75 | 03:00.2 | 3.7 | over_devon | gym_finale_open | devon, crowd, cart, pour, red_pool, pop | pouring straight over a speechless Devon standing directly underneath. | foam_pour, impact_thud |
| 76 | 03:03.9 | 3.6 | glider_safe | gym_finale | crowd, booth, callout | Not a single drop hits Sam's glider. | ding |
