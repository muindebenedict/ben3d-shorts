# blizzard-co: beat sheet, 3 ideas per scene, anti-template ledger
Voice: ElevenLabs "Larry" high-energy, trimmed to 56.30 s (1691 frames @ 30 fps). Style v10 (`setStyleV10`), winter kit v10.1 (`engine/src/style/winter.tsx`).
Asset scan: hero vehicle = ambulance -> Sketchfab "Shvan '92 Ambulance - Low Poly model" (CC-BY, Daniel Zhabotinsky) via `tools/fetch_model.py`; ground = Poly Haven snow-01 (CC0). Houses, furniture, heater, furnace, CO alarm, gurney: built in the toon kit (no asset needed). Casting: no real people or brands (cast.json empty).
Director checks: frame-0 hook (dad mid-haul, CO alarm pulsing in the open door) / connected camera (S1 crane, S4a macro -> pull-back, S7b alley -> cross-section, S10 pull-up to sunrise) / first-person POV (S8b eyelids) / foreground framing (S2-S3 window frame, S9a alarm macro) / explanation as a place (S7a alley drifts, S7b dollhouse cross-section + Callout) / peaks: door burst (S6b) + frozen-blue thaw (S10b) only / callback: the final shot returns to the frame-0 mattress, rope and family. Top-down flat-lay skipped on purpose: billboard people vanish from straight above; the steepest shot is the S6b floor shot (~27°).

## Per scene: words -> 3 ideas -> pick
| scene | words | idea A | idea B | idea C | pick |
|---|---|---|---|---|---|
| S1 0-6.43 | "This man dragged his sleeping family out into a deadly blizzard... and it's the only reason they woke up." | dad hauls the mattress across the yard, crane up to show the storm, drop back as eyes snap open | interior: dad lifts kids out of beds, door to the storm | top-down of footprints in snow leading to the mattress | A: frame-0 haul with the red CO alarm pulsing in the open door behind; crane up on "deadly blizzard", jolt + eyes open on "woke up" |
| S2 6.43-10.24 | "Next door, his neighbor watched from a warm window laughing." | push across the fence to the warm window, neighbour with cocoa | split screen cold/warm | through the neighbour's window from inside, family outside small | A: one push across the fence line, warm amber room vs blue night |
| S3 10.24-13.34 | "Are you crazy?! You're gonna freeze your kids to death!" | low angle: casement flies open, he leans out yelling and points | close-up of his mouth + speech bubble | the dad's POV looking up at him | A: low angle, spring-open casement, lean + point on "kids" |
| S4a 13.34-16.67 | "Inside, the neighbor cranked up a backup indoor heater," | dial macro: his hand cranks LOW -> MAX, heater grid ignites, high pull-back to the smug neighbour + family on the couch | thermostat on the wall spinning | heater flame through the grille, POV of the heater | A: macro with the hand on the knob (IK follows the pointer), glow flare on MAX, pull-back stacks couch above his head |
| S4b 16.67-20.27 | "piled on blankets, and sealed every door against the storm." | three quilts drop with squash on the couch, he walks to the door and tapes it shut | window shutters slam | top-down of blankets | A: drop-squash x3 synced to "piled on blankets", towel + grey tape strips grow along the frame |
| S5a 20.27-24.95 | "Outside in the freezing wind, the father refused to let anyone go back inside" | high yard camera: dad blocks his own porch door, arms spread; mom steps toward him; -18° thermometer | dad locks the door with a key | wide street shot | A: dad on the porch top of frame, family below in the snow, gust shake |
| S5b 24.95-27.31 | "even as his family shivered in the snow." | family under the quilt shivering, snow building on their heads | breath vapour close-up | thermometer dropping | A: slow push on the three faces, snow piling up (snowK 0.35 -> 1) |
| S6a 27.31-28.85 | "Hours later," | from behind the snowed-in family, an ambulance's strobes sweep in along the street | clock spin | sun/moon time-lapse | A (iris in): ambulance drives in diagonally, red/blue spill |
| S6b 28.85-33.74 | "paramedics broke into the neighbor's warm house... where the entire family had collapsed unconscious." | door bursts in (snow blast, shockwave, shake), medics rush in; high floor shot: neighbour on the rug, oxygen mask on "unconscious" | through the window from outside | heater POV | A: peak 1, mask placed on the word |
| S7a 33.74-37.46 | "You see, heavy snow had buried both houses' furnace vents" | alley between the houses: drifts rise and swallow both vents, exhaust chokes back; pan vent to vent | cutaway first | top-down drifts | A: pan from one vent to the other with FURNACE VENT tags |
| S7b 37.46-40.41 | "trapping deadly carbon monoxide gas inside." | dollhouse cross-section: red X on both vents, gas fills basement -> floors, CARBON MONOXIDE tag rides the molecule | molecule close-up | X-ray monitor | A: alley -> dolly onto the neighbour's section, family asleep in the gas |
| S8a 40.41-42.17 | "It's invisible, odorless," | the molecule ghosts out in front of him, he sniffs, shrugs | gas mask on/off | label on a jar | A |
| S8b 42.17-44.78 | "and puts you to sleep before you ever feel sick." | first-person: eyelids close twice, blur, head tilts | family yawning | clock | A (POV quota) |
| S9a 44.78-47.94 | "If an alarm goes off, opening a window isn't enough" | ceiling CO alarm macro, ppm climbing; dad opens the window, gas stays, big red X | phone notification | split screen | A |
| S9b 47.94-50.74 | "you have to get outside immediately and call for help." | reverse of frame 0: he drags them out, then phone at camera showing "calling... 911" | ambulance dispatch | map | A (callback to frame 0) |
| S10a 50.74-54.28 | "His neighbor kept his family warm and almost lost them." | dawn from the road: wife on a gurney with oxygen, neighbour + kid under one blanket on the kerb, ambulance strobes | hospital bed | split-screen warm/cold | A |
| S10b 54.28-56.37 | "He froze his... and saved them all." | snow-covered family frozen blue -> sun rises, thaw, everyone beams, pull up | hug close-up | title card | A: peak 2, golden thaw on "saved" |

## Anti-template ledger rows
video | scene | composition grammar | signature mechanic | entrances/transitions | environment/background | camera path | subject treatment
blizzard-co | S1 0-6.43 | low frontal haul -> crane up -> back down | mattress sled + rope IK, eyes snap open with a jolt | first | night blizzard suburb, blue + red alarm | frontal dolly, crane up/down | dad drag gait, family asleep on the mattress
blizzard-co | S2 6.43-10.24 | across-the-fence push | warm window vs blue night, cocoa steam | whip | neighbour's lit window, icicles | lateral push | neighbour laughing, mug
blizzard-co | S3 10.24-13.34 | low angle up at a window | casement springs open, lean + point | zoom | window frame foreground | low push-in | yell, angry point
blizzard-co | S4a 13.34-16.67 | prop macro -> high pull-back | hand cranks the dial LOW -> MAX, grid ignites | zoom | warm living room, red curtains | macro push, crane back | grin, family on the couch
blizzard-co | S4b 16.67-20.27 | couch tableau -> door | 3 quilts drop with squash, tape grows | cut | same room | pan to the door | throw, walk, tape
blizzard-co | S5a 20.27-24.95 | high stacked yard view | dad blocks the door, gust shake, -18° | whip | dad's porch, alarm-red window | slow push | arms spread, head shake, mom steps up
blizzard-co | S5b 24.95-27.31 | three-face push | snow builds on heads, shiver rig | cut | yard snow | push-in | sad shiver under the quilt
blizzard-co | S6a 27.31-28.85 | over-the-family diagonal | ambulance arrives, strobes | iris | street at night | drift | snowed-in silhouettes
blizzard-co | S6b 28.85-33.74 | door burst -> high floor shot | snow blast + shockwave, oxygen mask on the word | flash | dark room, siren light | shake, crane up/back | medics run + crouch, family collapsed
blizzard-co | S7a 33.74-37.46 | alley pan | drifts bury the vents, exhaust backs up | whip | alley between houses | pan vent -> vent | none (place explains)
blizzard-co | S7b 37.46-40.41 | dollhouse cross-section | gas fills floors, X marks, molecule tag | zoom | night section, earth | dolly alley -> house | family asleep in the gas
blizzard-co | S8a 40.41-42.17 | armchair close | molecule ghosts out, sniff + shrug | whip | warm room, TV | slow push | deadpan sniff
blizzard-co | S8b 42.17-44.78 | first-person POV | eyelids + blur | cut | warm room in haze | head droop roll | drowsy family
blizzard-co | S9a 44.78-47.94 | ceiling macro -> window | ppm climbs, window opens, big X | flash | dark blue room, red strobe | macro -> pull-back | dad worry -> shock
blizzard-co | S9b 47.94-50.74 | side tracking -> phone close-up | reverse of frame 0, 911 screen | whip | blizzard yard | track + push | drag, phone call
blizzard-co | S10a 50.74-54.28 | road-side stacked tableau | gurney + oxygen, shared blanket | iris | dawn golden street, neighbour's house | slow push | guilt, hug
blizzard-co | S10b 54.28-56.37 | close -> crane up to sunrise | frozen blue -> golden thaw, beam | whip | dawn, light shafts | push then pull up | callback to frame 0

## Delivery
- 1691 frames rendered as a resumable JPEG sequence (`tools/render_seq.py`; 23-38 f/min on 4 CPU cores, swangle) after the first mp4 render died at frame 816 (GLB load > 30 s frame timeout) and two container restarts.
- Audio: voice + 24 SFX, two-pass loudnorm -26.2 -> -14.6 LUFS (true peak -4.2 dBFS), AAC 192k stereo. Final: `99-exports/blizzard-co.mp4`, 720x1280, 30 fps, 56.37 s.
- Credit (CC-BY): "Shvan '92 Ambulance - Low Poly model" by Daniel Zhabotinsky (https://sketchfab.com/3d-models/none-2856dd3c61f940909dced9a5c0379484), CC Attribution. "Snow 01" by Rob Tuytel (Poly Haven), CC0.
