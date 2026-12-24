# Hybrid25D kit 3: the default toolbox for every new Hybrid25D video

Source: the frame-by-frame study of 20 TOI videos (`docs/studies/toi-2026-12.md`). To study another channel, follow
`docs/studies/README.md`. Kit 3 only **adds**: Episode 1 code paths and stills stay pixel-identical, and nothing here is on
unless a beat asks for it. Look, ink, light and costume rules of `HYBRID-25D-V1.md`, `docs/ref_style_guide.md` and `RULES.md` still hold.

**Turn it on:** `import * as K from "../../hybrid25d/kit3";` in the episode. That one import registers every v3 set, item and HUD kind.
**Stage for every new video:** `<Hybrid25DStage beats={...} cast={...} style="v2" shadowMode="crisp" fluid />`. `fluid` is the owner's standing wish (Dec 2026: "rich, not robotic"), see section 5.
**Check it:** `node scripts/h25-kit3-smoke.mjs` (6 s, no rendering) then a tag `kit-h25-<name>` (cloud stills), see section 12.
**Never** copy a studied channel's characters, logos, signs or shots. The kit holds craft, not their content.

## 1. The ten rules that lift a video above Episode 1
1. **Cut faster.** `PACING3`: 28-34 cuts a minute in action, 22-26 in feeling, never under 20. Median shot 1.2-2.2 s, nothing over 4 s
   unless it is a planned hold. At least 14 cuts in the first 30 s. Plan with `cutPlan3(dur, { kind })`, lint with `pacingCheck(shots, sets)`.
   These are the numbers for chases, gags and montages. Told scenes and dialogue use **story pace** (`PACING3.story`, `pacingCheck(shots, sets, "story")`, `h25-shot-check.mjs --pace story`): 16 to 26 cuts a minute,
   median 2.2 to 3.4 s, up to 6 s, at least 8 shots in the first 30 s. It must never feel rushed (owner, Dec 2026).
2. **Change the place.** A new place, or the same place in a clearly new state, every 20 s. (Episode 1 once stayed 335 s in one gym.)
3. **One light idea per scene** (`LIGHT3`): a warm pool in a navy room, neon street, orange dream. The face is the bright spot.
4. **One readable idea per shot.** Hero in the safe box (`SAFE3`), calm background, no readable text on walls, no two props fighting.
5. **Everybody has an own silhouette.** Extras come from `extra3(seed)` or a role. A uniform crowd (`uniformRow`) makes the mustard hoodie pop.
6. **Faces lead.** Change order: blink, pupils, brows, mouth last, hold about 1 s (`acts: [{ do: "take", t }]`). Reaction shots 0.6-0.9 s.
7. **Speech drives the body** (`speech`), never random mouth flaps. The push-in stops when the person starts to talk.
8. **Every hit has a result:** dust, crack, flinch of the neighbours 3 frames later, camera shake on the same frame.
9. **Feet, hands and floor.** A feet or hand insert about every 20 s; puddles, light patches and shadows on the floor.
10. **Slow the end down.** The last shot holds 4-10 s on one face or two hands.
11. **No bare metre.** A street, a room and the inside of a car must show that somebody lives there: worn walls, goods in the window, sockets, crumbs, a cup in the
    holder. Detail sits **behind and beside** the acting line, in calmer colours than the hero, and is never a word. Look at the frame and ask "what is empty?"
12. **Nobody is a plank and nobody freezes.** `fluid` on, and never let one straight line run from the feet to the head for longer than a moment.
13. **Just in time, then keep it:** only the vehicles and places a script really uses get the full detail bar (section 1b), before rendering, and they go back into the kit.
14. **Never a bare voice with sharp effects over dead silence.** One low background sound runs under the whole video (section 6b).

## 1b. Just-In-Time Rich Detail Bar
**Build or upgrade on demand, save for reuse.** Never upgrade the whole library in advance. When a script uses a simple asset (trucks, buses, any place outside the upgraded
street and the 8 rooms: `docs/FOLLOW-UPS.md`) or a new one (tractor, boat, beach, zoo, ranch), bring **only that vehicle or set** up to this bar before rendering, put it into
`vehicles3.tsx` / `cabin3.tsx` / `sets3.ts`, check its still, commit it. The library grows with every video.
**The finish is not negotiable:** rich, lived-in, sharp and clear at once, at 1080p and on a phone.
- Clean sharp surfaces with small detail that has a reason: seams, bevels, wood grain, stitching, cracks, peeling paint, reflections in glass. No flat one-colour slabs, no blocky shadows.
- Deep light, strong balanced colours, crisp contact shadows, clear air. No washed-out haze.
- **Clarity over clutter:** richness comes from layered materials, light and well-placed things, never from text, overlapping shapes or busy detail right behind somebody who talks.
  The silhouette reads in half a second.

**Vehicle or cab (inside or close):** real seats with belt or harness; the controls of *that* machine (wheel, levers, pedals, gauges: a tractor is not a sedan dash); lit, readable
instruments; clear glass with the world passing outside; worn and new materials side by side; only things that belong there (**no fare meter outside a taxi**).
**Place or set:** three layers (something close in front, things in the middle, a soft 3D background); worn surfaces and ground (cracks, paving, ruts, tracks, foam, drains, fences);
things people left there that fit (bikes and pigeons in a street, driftwood and towels on a beach, hay, mud and tools on a ranch); crisp contact shadows; light from one side.
**Effort where it counts:** small clutter for hero shots, close-ups and places that come back. A one-second wide shot needs less clutter, but still full light, colour depth and clean shapes, never a bare or unfinished corner.

## 2. People
- **56 roles** (`ROLES3`, use the id as the actor id or in `cast`): nurse surgeon paramedic firefighter police lifeguard builder mechanic
  janitor farmer fisherman waiter baker courier office_boss office_worker salesman scientist pilot astronaut diver boxer strongman
  karate_kid runner coach cyclist toddler little_sister granny old_timer angry_neighbor sleepyhead tourist punk gamer skater_girl
  cool_teen kid_hero rain_kid bride groom king queen magician pirate caveman graduate. Late Police film: brick bean nora okoro bath_man bus_driver
  photographer half_groom (half a haircut that keeps its side of the picture, hair `half_cut`).
- **Unlimited extras:** id `extra3_<n>` (bright) or `extra3m_<n>` (muted, for backgrounds), or `extra3(seed, { build, tone, keep, hats })`.
  13 builds: the old five plus toddler lanky wide muscular stocky pear hunched petite. `uniformRow(role, n)`, `family3(seed)`.
- **Mix and match** in a `CharacterSpec`:
  hair mohawk man_bun bowl_cut curly_long space_buns side_braid comb_over receding mullet emo_fringe pixie hime_cut side_pony curlers
  bedhead tuft bald flat_top half_up. Hats beret top_hat cowboy party_cone crown bike_helmet fire_helmet headphones goggles_up ushanka
  sleep_mask bandana grad_cap flower_crown paper_boat aviator turban space_helmet big_bow santa_hat.
  Glasses sunglasses aviators swim_goggles glasses_3d eye_patch monocle star_glasses cat_eye. Beards handlebar soul_patch long_beard
  sideburns pencil walrus. Marks scar rosy deep_wrinkles war_paint big_freckles monobrow plaster.
  Clothes scrubs pajamas puffer leather_jacket hawaiian tank_top turtleneck gi bare_chest raincoat uniform_shirt fire_coat robe gown
  pinafore suit_tie skirt_set wetsuit space_suit tuxedo. On top: hi_vis life_jacket bow_tie bib_number towel_neck medal fanny_pack sash
  cape name_tag suspenders belt clock_badge towel_waist. Also clothes duck_pajamas. Shoes: `parts/outfits3.ts` `shoe3`.
- **Palette rule:** top against background at least one clear step in lightness; only one person per shot wears mustard, the hero.
- One spec per actor id for the whole video. New recurring person: add a role in `roles3.ts`, never a one-off drawing.

## 3. Faces (`EXPR3`, plus the old `EXPR`)
terrified panicked dumbfounded blank startled uneasy tearful crying sobbing sad crushed guilty begging glare furious shouting seething
annoyed disgusted pouting laughing laughing_tears delighted starstruck lovestruck cheeky relieved mischief smug innocent sleepy exhausted
yawning asleep dizzy knocked_out sick pained freezing suspicious side_eye curious stern nervous sheepish puzzled idea determined bored
embarrassed kiss eating squished. Face overlays (sweat, tears, gloom bars, shock lines, notes, question mark) come with the preset.
Two different expressions in one shot beat two equal ones. An unknown name falls back to calm: the smoke test reports it.

## 4. Hands, poses, props
- **Arms** (`arms:`): hold_up hold_high hold_mouth hold_front_one hold_face carry_low carry_two pole_two read_two offer_one eat hug_one
  serve cane thumbs_up thumbs_down ok_sign peace_sign stop_palm finger_up count_two count_three shrug facepalm chin_think hands_clasp beg
  rub_hands fists_up cheeks cover_ears cover_eyes salute heart_chest knock push_wall pull_rope wheel handlebar typing hang_up fly
  arms_back victory claws_up zombie hug_self air_quotes present_side wide_open pinch_small point_up point_down point_back point_self
  scratch_head wipe_brow fists_down swim_fwd dab whisper.
- **NATURAL HANDS AND ARMS (owner's standing rule, December 2026: every character, every still, the final render and every future video).** On by itself with `fluid` (`STYLE.hands`). Finished films keep their old hands.
  Ask of every hand in every shot: would a normal person's arm and hand look like this while doing this?
  1. *Human hands* (`hands4.ts`): a palm, four fingers with their own lengths and lines, a thumb with a root. Never a mitten, a ball or three sausages.
  2. *No fist without a reason.* A fist is for a grip, a knock, anger or fear. A hand at rest, on the lap, on the chest or beside the leg is open and softly curled (`relaxed`); an empty grip is drawn open by itself.
  3. *Knuckles outside, thumb inside.* The hand nearer to the camera shows its back: knuckles and fingers going round the thing, no thumb (`backfist`, `wrap`). Only the far hand shows curled fingers and a thumb.
  4. *Elbows hang.* Low hand = elbow out (front view) or back (side view). Hand at the chest, the mouth or higher = elbow under it. Never an elbow up beside or behind the head while the fingers show in front of it.
  5. *One arm, one layer.* A hand at the face lies in front of it with its whole arm (automatic, `atFace`). A hand is never split from its arm by the head. `over: false` only for a hand that is really behind the head.
  6. *A body that does the job.* Putting something heavy down = kneel (`stance: "kneel"`) and leave the hands on it, open; lifting = bent knees; tired = hands resting on the thing or on the hips (`on_hips`, open hands).
  7. *Grips (owner's pictures of the bed and the bathtub, December 2026; local copies in `refs/grips-owner/`):* the near hand closes round the EDGE of the thing, open, back to the camera, four short fingers over the edge, thumb along the top
     (`shape: { near: "round" }`: bed post, tub end, chair arm, the arm of a person). The second hand carries from below (`far: "under"`, four fingers curl up in front of the rail) or is out of sight behind the thing (`far: "relaxed"` on a point inside it).
     Never two hands side by side on one post, never a palm that pushes against it, never a hand in the air beside it. The carrier stands BEHIND the front of the thing (no `pull`) and `pin.over` lays only the hand in front of it.
     Other shapes: `drape` = fingers hang over a rim or a blanket (`elbow: "down"` for the blanket), `grab` = over the top of a post or knob (pulling), `wrap` = cups and bottles. Carriers stand at arm's length, never with the grip in front of their own belly.
  8. *Check:* `h25-shot-check.mjs` reports impossible arms (`arms`: elbow over a low hand, hand behind the head, an elbow that jumps) and palms off their grip (`hands`). It cannot see taste: look at every still at full size as well,
     and at the hand sheet (`LateHandSheet`, job word `hands`) after any change to `hands4.ts` or `rig2d.ts`.
- **Hands and the head:** the near shoulder sits behind the middle of the head, so a raised near hand would land on the face. One-hand gestures and
  high holds therefore use the front arm (`FAR_ARM3`), and hands that touch the face carry `over: true` (drawn after the head). New arm presets follow this.
- **Stances** (`stance:`): power horse squat push_hard pull_hard tiptoes proud slump hero_land cross_legs lean_back sneak_pose ready
  ride_seat scooter drive float dangle_legs stride knock_kneed.
- **46 hand props** (`prop:` on the actor): umbrella umbrella_closed ice_cream balloon microphone flashlight shopping_bag suitcase
  skateboard camera megaphone map trophy broom mop hammer book envelope money burger apple soda popcorn flower bouquet game_pad cane
  briefcase box pizza_box toy_plane remote magnifier gift fishing_rod torch candle lollipop spoon alarm_clock pail plant_pot paint_roller
  baton wallet plunger. `HOLD3[prop]` is the arm preset that fits it. `propRot`, `propHand` fine-tune.
- **Things people read face the reader** (owner, December 2026): `book`, `map`, `flyer` are drawn from outside. The camera sees the cover and the edge of the pages, never the written side.
  Both palms hold them (arms `read_book` / `read_two`), start shut with `book_shut` and change to `read_book` = the hands really open it; `pageTurns: [t, ...]` on the actor turns pages.
  True size: a school textbook is about as wide as the shoulders when open, thick, with its title in big letters on the cover (the one place where a prop carries words).
- **Hands on real things: `pin`** (`hold3.ts`) on the actor: `pin: { near: [x, y, z] | path, far: ..., on: [{ t, v }] }` keeps a palm on a point of the 3D world for every camera: a bed post, a rail, the edge
  of a blanket (`K.blanketGrip`). Use it whenever somebody lifts, pulls or holds a set thing; a fixed arm preset only points near it. Stand the figure so that the arm keeps its normal length
  (`h25-shot-check.mjs` reports a palm more than 3 cm off). An arm squeezed to a third of its length looks broken: put that hand somewhere else or under the blanket.
- **More `pin` options (Late Police Acts 2-5):** `aim` = where the fingers point (degrees of freedom of the wrist; `{ near, far }`), `none: "near" | "far"` = this arm is out of sight behind the other person (hug, crowd),
  `arm: 0.5` = the whole near arm lies in front of the person who stands before it (an embrace), `elbow: [x, y]` = where the elbows hang; for a panel held in front of the body `elbow: [1, -0.1]` keeps both sleeves in the picture.
  `near` is the arm close to the camera: in front view with `facing: -1` that is the one on the RIGHT. Swapped sides cross both arms behind the panel and only two loose hands stay visible.
  Pins also work on rolled bodies (lying, carried). `plane: 0` on the actor = the card keeps facing the front of the set (somebody in a bed, so that the blanket and the body stay together when the camera swings).
- **New arm presets:** `hold_wide` (big flat thing) `watch_look` `lie_still` `lick` (ice cream under the mouth) `straw` `brush` `hold_point` `hold_wave` (keeps the prop, waves with the other hand) `stretch_up` `snack_dip` / `snack` (fingers in the bag / chip at the mouth) `call` / `call_in` (phone at the ear).
- **A wave moves the RAISED hand** (`waveHand` in `performance.ts`): the forearm sweeps, the wrist lags it, the other arm hangs still. It works for the arm preset `wave`, for `acts: [{ do: "arms", arms: "wave" }]` and for background people
  (`CROWD_POSES` with `wave`: ten drawings of one wave, `items.tsx`). Give a wave at least 0.7 s, or it reads as a twitch. Before a film patch, `node scripts/late-changed.mjs <act> <old commit>` lists every shot whose poses change.
  A pose that raises a hand past the face for a few frames (act `flinch`, run into `belly`) covers the mouth: leave the act out and change the arms directly.
- `cardW` in a character spec = a wider canvas for very wide bodies (Brick 1088), otherwise a bend is cut off at the card's edge.

## 5. Motion
- **Gaits** (`gait:` while the path moves, `mode: "walk"`): stroll jog sprint super_run heavy sneak march tiptoe stagger tired waddle.
  `footfalls(track, gait, H, a, b)` gives the step times for dust, sound and camera bumps.
- **Feet rule:** a sole on the ground never glides. In `moves3.ts` use `stance()` (step out, hold, step back one foot at a time) for any act that moves planted feet;
  `legs()` is only for feet in the air. Check with `node scripts/h25-feet-check.mjs` (1 s, every gait, stop and act; `--all` lists the numbers).
- **Acts** (`acts: [{ do, t, d?, k?, dir?, keep?, expr?, arms? }]`, layered on the keys): take flinch dodge push pull sudden_stop slip
  fall_back fall_fwd faint trip get_up joy_jump land double_take nod shake_head head_bob laugh sob shiver sneeze yawn gulp bow facepalm
  think celebrate dance sleep_sway idle_shift stomp tap_foot peek recoil punch kick throw catch look_around pant lean_in float
  ride_bounce stretch point_out.
- Crowds never react together: `crowdAct(ids, act)` spreads the start by 2-9 frames.
- **Fluid layer** (`fluid3.ts`, stage prop `fluid`): the keys and acts give the poses, the layer gives the motion between them, from the animation principles. Every body part has
  its own damped spring (`FLUID`): hips lead, then chest, head, hands, last hair and strings. Small dip the other way before a move (anticipation), small pass over the
  goal and settle after it (follow-through), hands on arcs (height first, reach second), a curved back (`HIP_SHARE`), soft elbows and knees, real turns through the front view,
  a living hold (breath, weight, small looks) instead of a frozen one. Coats, robes and skirts hang from the hips and trail. A stoop is a round back.
  So: write **clear poses with time between them** (0.35 s or more), do not add in-between keys by hand, do not switch `breathe` off.
  Feet, hip height and paths stay untouched, so planted feet stay planted. Off by default in the code: Episode 1 keeps every pixel.
  Check: `node scripts/h25-fluid-check.mjs` (no jump, no freeze, no endless wobble, no crossed arms in a turn, no wing elbows). Numbers miss things: always look at every 3rd frame of a turn and of a big gesture too.
- **Acting layer** (`acting3.ts`, part of `fluid`): what still made people look like machines after the fluid layer, and what was changed. Do not go back.

  | what was mechanical (measured) | now |
  |---|---|
  | the standing body was one or two sine waves (repeat 0.70 of 1), blinks came every 3.7 s like a clock (spread 0.15) | `balance` (weight on one leg, a real shift every 2-5 s, shoulders answer), `breath` and `drift` without a period (repeat 0.33), uneven and double `blinks` (spread 0.67) |
  | eyes glided for 4 frames | they jump in 1 frame, lead the head by 4 frames, look where the head is going, then rest and wander (`glance`) |
  | 3.3 body parts moved on every stressed word | 1-2 parts, a few frames apart, sometimes none; brow comes before the word |
  | a gesture on every phrase (100 %) | about 2 of 3; the named word first ("I", "you", "big"); 0.35-0.9 s hold on the stroke, slow way back |
  | only 1 of 3 sentences ended in a rest | 7 of 10: everything stays quiet about half a second after a line has landed, then the body takes a new position |
  | both hands moved as twins (0.83 of 1, 0.8 frames apart) | one hand leads, the other comes 3 frames later and smaller (0.06). Hands that hold or touch something stay exact |
  | hand and elbow arrived together | the elbow goes first, the forearm swings after it |
  | every step of a walk was the same drawing (1.6 %), after a stop the chest stood still (0.2 deg) | arm swing differs from step to step (3.6 %), the chest carries on over the feet and swings back (4 deg) |
  | in a turn the hands crossed over the chest in an X; on the way in and out of a shrug the elbows shot up like wings (steps of 25 % of the body height) | every hand stays with its own shoulder (the front arm becomes the back arm); the elbow keeps the side of the pose it comes from or goes to and stays under the shoulder (9 %) |
  | held shots were frozen | `livingCam`: slow uneven drift of half a percent of the picture, a third of that on moving shots. `live: false` on a beat locks it (charts), `live: 0.5` halves it |
  | walks pushed over long paths took 6 steps a second | `K.paceOf("stroll")` = natural speed in m/s (about 0.5); `K.MAX_STEPS`; the sound planner warns |

  Fast reactions (`take`, `flinch`) stay snappy: 2-3 frames from 10 to 90 %. Check: `node scripts/h25-acting-check.mjs` (all 15 numbers with their limits; `--src <old engine>` compares).

## 6. Speech from ElevenLabs timestamps (`speech3.ts`)
```ts
const words = K.wordsOf(json);                      // prep_voice words.json, ElevenLabs characters + times, or [{ word, start, end }]
const lines = K.castSpeech(words, [{ id: "you", from: 12.1, to: 15.4, mood: "excited", stress: ["never"] }], beatStart);
actor.speech = lines.you;                           // mouth shapes, blinks, brow pops, nods and hand gestures follow the words
listener.keys.push(...K.listenKeys(words, { react: "startled", reactAt: 14.2 }));
K.cutPoints(words)                                  // good cut times: 0.07 s before a phrase starts
```
Moods: neutral happy excited sad angry scared sly tired whisper shout. A mood also brings its own face (a stronger one on a phrase that ends in "!")
as long as the keys say no expression or `calm`; a keyed expression always wins, `face: false` turns it off. `gestures: false` when the hands are busy. `speech` replaces `talk`.
The words choose the acting (`speechPlan`): the same script always acts the same. Want more or less? `energy: 0.7 .. 1.3`, not more keys.
Narrator only (our episodes): `mouth: false` keeps the lips still while brows, nods and hands follow the voice, and `accents(words)` gives the
stressed words for acts, cuts and effects.

## 6b. Sound: one low background, soft effects (`tools/score.py`, `sound3.ts`)
**One uniform sound for the whole video** (owner's decision, 23 Dec 2026): the same quiet low background from the first to the last second. **No music per scene, no sound per room.**
Measured on one minute of TOI: never silent, always about the same level, about 25 dB under the voice between words. Ours is our own: slow low cellos, soft plucked bass, a few marimba
notes, a breath of air, written bar by bar so it never loops (real CC0 recordings, `assets/audio/low-bed`).
```bash
node scripts/h25-sound-plan.mjs src/episodes/<name>/beats.ts ../02-videos/<name>/sound.json        # in engine/: soft effects on the frames that make them
py tools/score.py mix   --voice <voice> --plan 02-videos/<name>/sound.json --out out/<name>/mix.wav --stems out/<name>/stems
py tools/score.py check --stems out/<name>/stems --plan 02-videos/<name>/sound.json                 # must print 0 findings
```
| | level against the voice |
|---|---|
| background under words | -25 dB, and it gives up its treble there, so consonants stay clear |
| background in pauses over 0.45 s | -20 dB: down 0.13 s before a word, up again in 0.6 s |
| effects | -16 dB (a fall) to -28 dB (cloth), 3 dB less while somebody speaks |
| finished film | -14 LUFS, true peak under -1 dBTP |

- **Bed IDs:** there is one, `bed: true` (house sound). A licensed track for the whole video goes into the same slot: `music: { file, credit, licence }`; without credit and licence the mix stops.
  The file stays out of Git (`audio/music/`). Never take sound from other channels.
- **Silence on purpose** (`drops: [{ t, d }]`): 0.25-0.6 s right before the biggest punchline, once or twice in a video, never by default.
- **Effects are soft and never twice the same:** own pitch, length and level per take, slow attack, no sharp highs (`score.py audit` lists every old effect before and after), all in one small room.
  Steps sit on real footfalls with the sound of the floor. Talking gestures make no sound. New foley goes into `FOLEY`. No voices, laughs or cheers.
- **Soft place ambience only when the owner's brief asks for it** (`rooms: [{ t, d, kind }]` in the plan, kinds in `ROOMS`: home night class street garden bus). It is a layer of its own
  (`stems/rooms.wav`), -37 dB under words and -31 dB in pauses, starts 0.2 s before the cut, and lies on top of the one background, never instead of it. A plan without `rooms` has none.
- Cast with ids of its own: `h25-sound-plan.mjs <beats> <plan> --cast <cast.ts>:<NAME>`. Sounds placed by hand stay in a small script (`tools/late_act1_cues.py`) that runs after each new plan.
- Episode 1 keeps `tools/audio_mix.py`; new videos use `score.py`.

## 7. Camera (`cam3`, `both((port) => ...)` returns `{ cam, cam9 }`)
push breathe crash vertigo face eyes dutchFace react two group heads over crowdPeek ring worm heroLow highSmall god plan feet gap macro
side lead chase passBy pullReveal tiltUp craneUp freezeOrbit carNose carSide windscreen wheel bumps tense meter.
`over(from, to)`: set `back: true` on the actor `from`. `plan` looks straight down: people are flat there, so use it for cars, rooms and maps (for people take `god`).
16:9: faces inside `SAFE3.land.face`; 9:16: faces in the upper 62 %, captions from
64 to 76 %, nothing important in the right 14 % (player buttons). In 9:16 show two people stacked in depth, not side by side.

### 7b. Camera flow: calm inside a scene, one fluid move when the scene changes (`flow3.ts`, default for new videos, opt-in per shot)
**Owner's rule (24 Dec 2026): the story must never feel rushed or played at double speed.** A fluid move belongs to a change of SCENE (another place or another time) and lies in the pause after a sentence.
Inside a scene, and while anybody talks, narrator included, the camera is calm. The first sample broke this (7 shots in 10 s, a big move at every cut, whips of 6 widths a second) and was turned down.
Measured on RicksClips3000 (`docs/studies/ricksclips-2026-12.md`), slowed down for told stories. `cam3` picks the framing, `live3` moves it, `flow3` joins the scenes. Sample to copy: `engine/src/episodes/camdemo` (32 s of a real story: 12 shots, 3 changes of scene).
```ts
const L = { dur: d, set: "living3" };                                  // set = keeps the picture inside the set; port: true for cam9
{ id: "ask",   cam: K.live3.push(k1, L) }, { id: "answer", cam: K.live3.drift(k2, { ...L, dir: 1 }) }, ...
const cut = K.pause3(words, 47.3).cut;                                 // the pause of the voice nearest to 47.3 s: the scene changes there
export const ACT = K.flow3(beats, { bus_stop: { by: "glide", dir: "left" }, night: { by: "melt" } });   // key = the first shot of the NEW scene
```
| Inside a scene: `live3` | What it does | Use it for |
|---|---|---|
| `push` | creeps in 1.4 % a second (`energy: "normal"` 2.6 %) | the default of every talking or thinking shot |
| `drift` | slides past, the person stays, the room moves behind them | listeners, waiting, two people, mood |
| `reveal` | pulls back and lands on `k` | what stands around the person is the joke or the news |
| `travel(a, b)` | one slow way from framing to framing, a whole sentence long, soft at both ends | the slow approach to a face or a detail, instead of a cut |
| `follow` | comes after a walker with a soft spring, room in front of them, glides to rest | every walk or run over 1 s. `at: K.pathOf3(actor.path)`; put posts, trees or people at z 0.6 to 1.5 |
| `hold` | locked, not even breathing, 0.4 to 1.4 s | deadpan, a number, the second after bad news |

Cuts inside a scene are plain cuts between calm shots. Better still: one longer shot instead of two short ones of the same action.

| Change of scene: `flow3` | Camera | Use it for |
|---|---|---|
| `glide` (left right up down in out) | **the default.** Eases away for half a second, both pictures move the same way while they blend (12 frames), lands softly in a second. 0.6 widths a second at most | the story goes on somewhere else. `dir` = where the person looks or the thing drives off to |
| `melt` | both shots creep on while one turns into the other, 16 frames | time passes, night falls, dream, memory |
| `motion` | the second shot starts at the speed and way of the first, no blend | somebody walks out of one place into the next |
| `through` | flies slowly at `at` (24 to 44 frames), nine frames of blend | a door, window or screen leads into the next world. The thing must be as wide as the picture at `near` (0.4 m at 0.3 m) |
| `wipe` (pillar wall door person) | something dark passes the lens and hides the cut | change of place on the same walk |
| `bleed` | a soft share of the motion goes over the cut | a very quiet change |

| Only for a shock without words | |
|---|---|
| `flow3` `crash`, `whip`; `swift3.snap`, `swift3.flight` | being caught, a slammed door, a sudden "meanwhile". At most 4 a minute, usually none. Never in a dialogue, never under the narrator |

**How often.** Only where the scene changes: in a two-minute story about 8 to 12 times. Not every change needs one, a hard cut is right for a surprise. The same join twice in a row only for `glide`, with another direction.
The way must mean something (he looks left, so we go left). If you cannot say why it is there, cut.
**Timing.** Cut at `pause3(words, t).cut`. The shot before a join stays at least 1.5 s, the new scene opens on a picture that needs no reading for its first half second.
**Shot length.** Story pace: 2.5 to 3.5 s a shot, nobody cuts in the middle of a sentence without a reason. Only chases and montages use the fast `PACING3` numbers of section 1.

**When NOT to move** (only `push` calm, `drift` calm or `hold`)
- while words are said: nothing faster than 0.3 widths a second (`FLOW3.talk`); on the punchline and in the first 0.3 s of a line the face is sharp and in one place;
- while something must be read (label, number, sign, phone): `hold`;
- on a deadpan look: the joke is that nothing moves;
- when somebody does small work with the hands, or when two people already run through the picture: one mover at a time;
- when the set is small: a clamp that leaves nothing of the move (elevator, cabins) says so. Take a hard cut there. Inside cars only `push`, `drift`, `hold`;
- in Episode 1 and in finished films: never add it afterwards.

**What the kit does by itself.** The set always fills the picture (`cambox3.ts`, shorter or slower move near an edge). The speed is the same on both sides of the cut. Light smear only while the camera moves, never on a rest. One shadow box per shot, fitted to the calm part.
**What the check refuses** (`h25-camera-check.mjs --say WORDS`): a move while words are said, a blend inside one scene, two joins with less than 0.8 s of calm between them, more than 4 swift moves a minute.
**What you must do.** Paths of people run on 0.6 s after a `glide`, `melt` or `through` (the old shot is still seen for 9 to 16 frames). Labels start after the move has landed and end before the next one. A new set or a moved wall: `node scripts/h25-cam-bounds.mjs`.
Do not put a join next to an `insert` or a shot with `play` (footage speed). `foregroundWipe` (a person who walks by in the world) is still there; `wipe` covers the picture for certain.

## 8. Places and light
- **39 sets** (`set:`), each with `SPOT3[id]` = light, standing points, seats, walk line and a wide camera pair. Start a beat with `...K.place3("cafe3")`.
  street3 street3_rain street3_night living3 living3_night kitchen3 office3 hospital3 cafe3 shop3 corridor3 elevator3 elevator3_open bus3
  metro3 park3 play3 beach3 sea3 forest3 roof3 roof3_night market3_night stage3 ring3 moon3 doll3 (four-room cutaway house) and plain colour
  stages void3_{cream coral teal navy plum mint sky mustard}. From the Late Police film (`sets/v3/late3.ts`): kid_room3 home_hall3 geo_class3 bus_stop3 wedding3 clock_square3
  bed_wall3 (tight shots only). `taxi_cabin3 family_cabin3 beater_cabin3 rideshare_cabin3` = inside a driving car (section 9).
- Acting line z = 0. Cars on street3 at z 2.6 or 5.2, y -0.12. New places: build from `sets/v3/blocks.ts` (rooms, windows, doors, furniture,
  shelves, street parts, puddles, light pools). Signs are icons, never words. The middle third behind the faces stays quiet.
- **Streets** (`sets/v3/house3.ts`): `shopHouse(b, x, z, w, { wall: "render" | "brick" | "stone" | "timber", icon, awning, floors, night, seed })` = a front with worn walls, deep windows, a stocked
  shop bay, roof, pipes, cables. `streetFloor(b, { x0, x1, z0, z1, road, night, wet, lane, cross })` = paving stones, kerb, drains, worn road. Street life: `bike treePit postBox
  meter pigeon bunting cable aBoard tuft manhole`. Keep tall things out of x -7..6 on street3: that is where people act.
- **Rooms** (`sets/v3/dress3.ts`): `room()` brings wallpaper, panels, mouldings and sockets by itself; `DRESS[setId]` adds what people leave around (books, mugs, toys, cables, crumbs).
  A new room gets its own `DRESS` entry, behind z -0.4. Inside a room use `paintM` of `blocks.ts` (soft shine), not the enamel of `look.ts` (it mirrors hills).
- **Light** (`light: K.LIGHT3.<id>`): day_blue (clear morning, first choice outside) day_rich morning low_sun (walk home, colours stay true) sunset (strong orange) rain_teal snow night_street neon_night dusk_market day_bright (light rooms, walls never tan) day_room lamp_pool
  night_room hospital office_cold elevator ring cinema dream future memory danger gloom power sea deep_green space. `mixLight(a, b, k)`.
- `chair3` has its back at local -z: yaw 0 = the person looks towards +z (the camera). A wrong yaw puts the back in front of the face.
- **Things that travel** (`home3.tsx`, items): `bed3` (modes sit / sleep / flat, blanket `cover`), `bathtub3`, `home_door3` (kicks, years of shoe marks, loose bottom panel), `piece3` (armchair, barber chair ...),
  `win_frame3` (looking out of a window), `scrape3` (drag marks). **Cloth is one piece** (`blanket3.ts`): one draped sheet over the body with a turned-back edge, `cover` 0 = lap, 1 = chin (keys = it is pulled up); never several shapes laid side by side.
  People: `K.bedSpot` sits, `K.bedLie` lies (head on the pillow, body under the duvet), `K.tubSpot` in the tub, `K.bedEnds` for the carriers.
  Carriers use arms `carry_two` and stand about 0.25 m from the edge of the thing; never the act `shiver` (it folds the arms).
- **Second box of things that travel** (Late Police Acts 2-5; `path | at, yaw, rock, floor`, hands on `K.spotOn(...)`):
  `haul3.tsx`: `fridge_open3` (door on a hinge, light, food) `alarm3` (rings and jumps) `haul3` (toilet and other big pieces). `ride3.tsx`: `sofa_ride3` (folds out to a bed, throw over the legs) `piano3` `loose_door3` `shoes3` (gather dust)
  `spider3` `jam3` (a street full of furniture; `watching: true` = everybody looks at the hero, `carriers: false` = everything stands still) `taxi_sign3`. `trip3.tsx`: `train3` (sliding doors, a real inside) `present3` (big and flat) `panel3` `unwrap3`
  (paper torn off in strips) `lace3` (macro: a foot on the loose lace). `bathtub3` takes `duck: [x, z]`: keep the duck away from the mouth of whoever talks. `home_door3` `gone: "room" | "hall"` = bottom panel missing, with the right room behind the hole.
- **Beds for big people:** `bed3` with `look` / `big`, blanket mode `"big"`, hands on the hem with `K.bigGrip`. `node scripts/h25-lying-outline.mjs` prints the outline of a lying body so that blanket and pillow can be fitted without a render.
- **More sets** (`sets/v3/late3b.ts` to `late3e.ts`): home_kitchen3 bathroom3 bath_hall3 den3 den3_night cinema3 stadium3 stairs3 bingo3 well3 neighbor3 (one house front) bridge3 platform3 (add the time: `platform3_445` `platform3_500`) station3 (police)
  station3_900 and class variants (`geo_class3_759` `geo_class3_open`). Clock faces inside a lit set need `glow`, otherwise the hands turn grey.
- **Two shots of one fall:** the second shot starts in the pose and tilt the first one ended with (`roll: [{ t: 0, v: -0.3 }, { t: 0.42, v: 0 }]` under the act `fall_fwd`), never upright again. Somebody who is picked up tips into the hands first and rises after that.
- `shadowFit: 2.4` on a beat = a finer shadow map for close-ups of a door, lock or table (saw-toothed shadow edges otherwise).
- `montage3({ sets, actors })`: same pose on 3-6 backdrops, 0.4-0.8 s each, a white frame between.

## 9. Vehicles (item `vehicle3`)
hatch sedan suv taxi police van ambulance pickup truck dump fire bus school_bus metro scooter moped motorbike bicycle food_cart kart boat
shopping_cart. `bus` meets the close-up bar: stripes, rub rail, poster, route sign, mirrors, roof unit, yellow poles. Wheels turn with the road, the body squats on take-off, dips on braking and rocks once for 12 frames.
```ts
const v = { type: "taxi" as const, path: [{ t: 0, p: [-9, -0.12, 2.6], ease: "out" }, { t: 1.4, p: [0, -0.12, 2.6] }] };
items:  [{ kind: "vehicle3", ...v, night: true, siren: true, hops: [0.9] }],
actors: [{ id: "you", mode: "stand", path: K.rideTrack(v, 0), keys: [{ t: 0, facing: 1, expr: "panicked", arms: "wheel", stance: "drive" }] }]
```
- **A car is a room.** Every passenger car shows its cabin through clear glass: seats, belts, dash, wheel, mirror (`cabinTop`). `lhd: true` = driver on the far side (seat 1), so
  the wheel and dash are in view; give that driver `arms: "wheel_side"`, `stance: "drive"` and nothing else (no `pull`, no hand positions).
- **People sit like people (`seat3.ts`, owner's rule).** Seat, wheel and pedals are built from the same numbers (`SEAT3`) the body is posed with. `stance: "drive"` = hips on the cushion for every height, knees bent,
  soles on the pedals, body facing where the car points; only the head follows `view`. `arms: "wheel"` / `"wheel_side"` = BOTH palms on the rim, `"wheel_one"` = one, anything else = passenger, hands on the thighs.
  The hands find the wheel for the camera of every frame, through the windscreen too: never place them by hand. A cab or cockpit of your own: put its seat and wheel at `SEAT3`, or the hands float.
- **A car is hollow.** Between the windows one sees seats, wheel, dash and floor, never a flat lid of body colour (it reads as water and the driver "sinks"). New body = `openTop(...)` + `cabinTop(...)`; the window line
  sits under the shoulders. Check: `node scripts/h25-seat-check.mjs` (hands, hips, feet, elbows, head room, empty space), then look at the car from outside, inside and through the windscreen.
- **What lies in the car fits the car** (`KITS3` in `cabin3.tsx`): taxi (fare meter, map, coins), family (media screen, child seat), beater (worn, no screen), rideshare (phone on a holder), police
  (terminal, radio), work (clipboard), plain. Default by type: only `taxi` has a fare meter. Change it with `inside: "beater"` or `inside: K.kitOf("family", { cup: false })` on the item. Seats, belt, wheel, lit
  dials and the passing street stay in all of them. Inside sets: `taxi_cabin3 family_cabin3 beater_cabin3 rideshare_cabin3`; another one = `K.cabinSet(id, kit, look)`.
- **Inside a driving car:** `set: "taxi_cabin3"`, camera `K.SPOT3.taxi_cabin3.wide`, `setOpts: { speed: 5.4, bump: [0.6], brake: 1.2 }`; the street rolls past, the hanging star swings.
  Driver at `[0, 0, 0]` with the overlay `seat_belt`; give everybody inside the same `bump: [0.6]` on the actor: the body hops off the seat, the hands stay on the wheel. Worked example: `engine/src/episodes/smoke/beats.ts` on branch `test/kit3-motion-smoke`.
- Keep shots readable: focus haze (`dof`) washes bright rooms and daylight out, so leave it off there; 0.2 at most in dark sets, never on a person who talks. Taxi under 6.5 m/s, faster and the wheels seem to turn backwards.

Seats: 0 = driver, near side. In a seat everybody's hips are on the cushion; on two wheels pass `rideTrack(v, seat, { who: "toddler" })` so the size fits the saddle: stance `ride_seat` (or `scooter`) with arms `handlebar`. Cameras: carNose, carSide, windscreen, wheel, plan.

## 10. Effects (item `fx3`) and animals (item `animal3`)
- `{ kind: "fx3", fx, at | path, t0, t1?, s?, dir?, col?, order? }`: super_speed speed_lines wind impact crack dust step_dust skid_dust shockwave
  poof splash ripples rain_splashes drips bubbles soap caustics godrays confetti sparks electric glint twinkle aura fire steam smoke_puffs
  stink leaves petals snow ash money fish hearts notes stars_spin birds_spin exclaim question spark_idea anger sound_waves sweat_spray
  tears_spray spit crumbs splat. Combos: `fxLanding(at, t)`, `fxSuperSpeed(at, t, dir)`, `fxSteps(times, path)`.
- Super speed: empty plate 8-12 frames, streaks 3 frames, empty plate 10 frames. One big effect per shot. In wide shots give leaves, petals, snow and confetti `s: 1.6-2`.
- `{ kind: "animal3", type, at | path, keys: [{ t, face, act, facing }] }`: dog puppy cat fox bear lion pig cow sheep horse rabbit mouse pigeon
  chicken duck penguin seagull owl crow turtle shark whale octopus crab snail. Faces calm happy smug angry sad shock sleep suspicious love
  disgust dizzy bored laugh scared. Acts idle sit bark sniff nod shake jump paw_nose wag fly peck hide tilt pant. An animal watching in
  silence is the cheapest joke there is.

## 11. Story devices (HUD kinds, `hud: [{ kind, ... }]`; options are commented in `devices3.tsx`)
| Need | Kind |
|---|---|
| the premise as one number, same framing 8-12 times | `meter3` (look digital, dial, watch, bar, thermo), `timer3`, `pill3` over a head |
| caught, photo, verdict | `freeze3`, `stamp3`, `rating3` |
| what somebody thinks, says, writes | `thought3`, `speech_card`, `chat3`, `notify3`, `search3` |
| rules, losses, choices | `triptych3`, `icon_grid`, `versus3`, `receipt3` |
| time and distance | `calendar3`, `route3`, `chip3`, `news3` |
| memory, dream, explanation | `drawing3` (crayon, squared or lined paper), `oval3`, `inset3` |
| the hero's own eyes | `eyelids3`, `hole3` (round key torn scope box slot heart) |
| energy and mood | `focus3`, `gloom3`, `bars3`, `divider3`, `wipe3` (iris stripes diag splat clock blocks) |
One device per shot, at most one new device per 20 s, and the same device returns as a running gag. 40 icons: `ICONS3`.

## 12. Checks (nothing renders on the owner's laptop)
1. `npx tsc --noEmit`, `node scripts/h25-layout-check.mjs`, `node scripts/h25-kit3-smoke.mjs`, `node scripts/h25-feet-check.mjs`, `node scripts/h25-fluid-check.mjs`, `node scripts/h25-acting-check.mjs`, `node scripts/h25-seat-check.mjs`
   (run together, under a minute). Per act: `node scripts/h25-shot-check.mjs <beats.ts> --export <NAME> --cast <cast.ts>:<NAME>` = cuts per minute, median length, hidden faces, 60 px margins, pinned hands. Camera of an act, both formats: `node scripts/h25-camera-check.mjs <beats.ts> --export <NAME> --cast <cast.ts>:<NAME>` (and `--port`) = empty stage in the picture, moves while words are said (`--say <exported words>`), blends inside a scene, swift moves (length, speed, rest after them), speed over every join, faces and labels 60 px inside while the camera rests, no face cut by the picture edge, one shadow box per shot; after a change of `flow3.ts` also `--self 1/2` and `--self 2/2` (every move on every set); after a new set `node scripts/h25-cam-bounds.mjs`. After a change of the blanket `node scripts/h25-blanket-check.mjs`. After any change of the rig, moves or performance also `node scripts/h25-ep1-same.mjs origin/main <act 1-5>`: everything painted for every
   character of Episode 1 must be equal (10 s per act, no rendering).
2. Tag `kit-h25-<name>` = all kit sheets; `kit-h25-only-sets-story` = a quick look at some groups; `kit-h25-full-<name>` = the sheets plus
   25 stills over Episode 1 acts 1-5 that must be **pixel-identical** to the published film code. Download the artifact `view` (small JPEGs).
   A mismatch passes only if the new image is **exactly** one the film code also makes (`tools/stills_recheck.py`: recorded in
   `engine/scripts/h25-ep1-known.json`, or seen in 5 more renders of both). `UNEXPLAINED` = look at the still, then repeat old and new code on
   several machines; 5 renders of one run tend to agree, so they prove little. Known unstable still: `a4_lock_dead` (3 px on the mat lettering, open question in `docs/FOLLOW-UPS.md`).
   Quick form: `kit-h25-only-full-pages`.
3. New part: add it to the matching module, to `Kit3Check.tsx` (grids fill themselves from the name lists), rerun the smoke test (it rewrites
   `scripts/h25-kit3-counts.json`), then look at the still. Never judge a part you have not seen.
- **After every HD render, before the owner sees it:** `py tools/film_strips.py strips` (8 moments of every shot) and `zoom` on the fast ones. Stills miss what happens between them. Seen in Late Police Act 1 and fixed:
  a stretching hand behind the headboard (arm looks cut off: use arms `yawn_up`), kneel to stand across a cut (start the next shot in the last pose of the shot before), an act that swings an arm holding a prop (give the act `arms:`),
  a vehicle path that ends exactly on the cut (brake dip in the last frames: let the path run on after the cut). Then patch only the changed chunks (`rerender` + `old_run` in `film_a<act>.json`, tag `late-film-a<act>-<n>`).

- **The cloud looks first, the laptop later:** every film run also makes the check strips and a small copy (`act<n>-strips`, `act<n>-light`); an older film gets them with tag `late-review-a<act>-<run id>`. Download those (16 MB), repair, patch, and fetch the
  full film only when it is final. Single shots: tag `late-stills-only-a5hug-a5tear` = three moments of each (start, middle, end), up to 13 shots per tag.
- **After repairs:** `node scripts/late-changed.mjs <act> <commit of the old film>` lists the shots that differ and the film chunks that hold them (plus engine files that changed: add the shots that use those by hand).
  `py tools/late_parts.py get <act> <run>` fetches only the rendered parts (ready before the cloud has joined them), `join` puts them together with the parts already here and compares every frame.
- **Flicker check on every film and film part:** `py tools/film_flicker.py <video> [first frame]`. A film is drawn by two browser tabs in turn, so anything one tab remembers wrongly shows on
  every other frame, and no contact sheet can show it. `ALTERNATE` is always a real fault (unless a prop shivers there); `POP` lines are often camera shakes: look at the frames. Both flicker checks follow the camera (`tools/film_motion.py`): whips, zooms and follow shots give no lines, a real flicker in the middle of a move still does. After a change of these tools: `py tools/film_checks_test.py`. The film job runs it too (`act<n>-compare`).
- **After an engine fix:** give the plan `"rerender": "all"` and the `old_run`: the job compares old and new film shot by shot (`tools/film_compare.py`, `act<n>-compare`: list, chunks, sheets old | new | difference).
  Replace only the chunks that changed. For an approved act, render its own old engine plus the one fix, so nothing else can change.
- **Sun shadows (fixed 24 Dec 2026):** the canvas switched shadows off on every frame and only a new light box switched them on again, so a shot could keep the shadows of the shot before it in one tab. Now
  `keepShadows` holds the switch, `shotBox` gives every shot one steady box (no shade jump in the middle of a shot), and the film job stops when a map was missed. Both need `STYLE.hands`; Episode 1 keeps its pixels.
- **Two surfaces at one height blink:** `node scripts/h25-same-depth.mjs [set ids]` builds the sets and lists surfaces that lie in one plane and overlap; run it for every new or changed place. Seen in Late Police: a light patch on a rug, a wall strip
  that came through closed doors. Heights on a floor: carpet tiles 4 mm, rug 5, foot shadow 8, shadow of things 13, contact shadow and shine 14, pool 16, sun patch 18. Doors stand 4 mm in front of the wall strip. In a film: `py tools/film_blink.py <video> <folder>`.
  Which shots and film chunks play in a changed place: `node scripts/late-places.mjs <act> <place ids>` (`late-changed.mjs` does not see sets).
- **A doorway needs its door:** the hallway `home_hall3` has only the hole. Every shot that shows it needs the item `home_door3` (`door()` in `late/kit.ts`). Seen in five shots of Act 2 as a black hole above the panels.
- **Several acts, one film:** `py tools/late_full.py format | sound | join | frames | decode | seams | sync | loud`. The picture is copied; the sound is built once from the act mixes (joined AAC files leave a gap at every seam) and the low background
  runs on through the seams (every act mix fades its own background out at the end). The finished mix is about 6 dB louder than its separate tracks: scale anything taken from a stem. A plain `concat` of films with AAC sound starts the picture 21 ms late (padding of the first sound packet); `join` measures that and takes it away, `frames` fails on it.
- **What the strips of Acts 2-5 found** (look for these first): labels or `?` marks on hair or behind a hat (use an expression without the mark on lying or tight heads), a bedpost or a duck across a mouth, a hand that hangs out under a box on the lap (pin both hands),
  a face cut in half by the frame edge while the camera moves in, somebody who stood there in the last shot and is missing in this one, elbows that stick out over a blanket, sun rays in front of the hair.

## 13. File map
`kit3.ts` (one import) · people `roles3.ts` `parts/cast3.ts` `parts/outfits3.ts` · faces `face3.ts` `expr3.ts` · hands and poses `hands4.ts` (natural hands) `hands3.ts` (older films)
`poses3.ts` `hold3.ts` · props `parts/props3.ts` · bed and blanket `home3.tsx` `blanket3.ts` · motion `moves3.ts` `fluid3.ts` `acting3.ts` · speech `speech3.ts` · sound `sound3.ts` `tools/score.py` · camera `camera3.ts` `flow3.ts` (moves and joins) `flowfx3.tsx` (smear, pass-by) `cambox3.ts` (made by a script) · light `lighting3.ts` · places
`sets/v3/blocks.ts` `sets/v3/sets3.ts` `sets/v3/house3.ts` (streets) `sets/v3/dress3.ts` (rooms) `sets/v3/cabin3.tsx` (cars inside) · `vehicles3.tsx` · `fx3.tsx` · `animals3.tsx` · `devices3.tsx` · `cel3.tsx` (live canvas card) · `Kit3Check.tsx`.
