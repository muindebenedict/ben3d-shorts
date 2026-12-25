# RULES (consolidated, in the user's own words + lessons from v1-v3)
1. Output locked: long-form 16:9, 1920x1080, 30 fps. 9:16 only when a 9:16 Short is explicitly requested (1080x1920). Voiceover drives everything; trim silences for fast pace.
2. Characters: full natural movement; real physics; feet on ground (+shadow); no morphing; no teleporting; no senseless actions; doors opened with hands properly; objects picked/thrown/dropped realistically.
3. Actions to support (build when needed, log in library): open/close door, pick up, carry, put down, throw, catch, push, pull, sit/stand, run, walk, climb stairs, fall, jump, eat, drink, cook, farm (dig, sow, water, harvest), work at desk/typing, phone use, point, wave, clap, cry, laugh, fear (cower), fight (punch/dodge/knock-back), celebrate, die (cartoon-safe: faint/fall, no gore).
4. Reactions: nervous = sweat drops + darting eyes + hunch + subtle tremble only at tense beats; shock = anticipation, jump-back, hands to head; every action has anticipation, follow-through, overshoot.
5. Camera: dynamic and meaningful (follow, push-in on key word, pull-back reveal, orbit, low/high angle); smooth easing; NO unwanted shake; positional shake only for real in-story impact and decays < 0.5 s; punch-ins use FOV.
6. SFX: only where needed, quiet (-14 dB under voice + ducking by `tools/mix_sfx.py`), sparse (<8 per 20 s), none on captions.
7. Captions: 1-2 words, white, black stroke, near the bottom, word-synced; at y ~69% only when a 9:16 Short is explicitly requested (1080x1920).
8. Time/nature adaptation: day->night with believable sun/moon motion, stars appear, lights turn on; farming shows seed->crop growth; seasons, weather and travel are shown, not just said. Think creatively per story.
9. Environments: 15-20 props per scene, textures, depth layers, light shafts/glow/dust; saturated grade; never empty.
10. Creative freedom: 3 ideas per scene, choose the most unexpected that serves the words; adjacent scenes never repeat layout/camera/transition/action; ledger kept.
11. Hygiene: nothing overlapping captions' key area, nothing new in the last 0.9 s before a cut, no watermarks/debug, no clipped glyphs, palette discipline per scene.
12. Process: setup once, ask only for script+voiceover, check stills yourself before showing, partial renders for fixes, report real progress, deliver files at every milestone.
13. Honesty: state what is approximate or impossible; never promise Blender-grade realism.
14. (v8) Frame-0 hook: open mid-action on a visual contradiction or physical moment; never an empty establishing shot.
15. (v8) Camera: connected multi-beat moves (macro prop -> pull back to hero, exterior -> push into interior/windshield) plus POV variety (top-down flat-lay, first-person, foreground framing through desk edges/bars/glass/dash).
16. (v8) Explanations are physical: 3D cross-section cut-aways, exploded views or in-world models/devices, never floating text overlays.
17. (v8) Peak FX restraint: faceTint / steam / eyeFx / ImpactCrack / Shockwave only on 1-2 peak beats; characters clean ~90 % of the time; echo an opening prop/motif in the ending payoff when it fits.
18. (v8) Light: one lighting mood per scene (MOODS preset), puppets' lightDir matches the key light, unlit textures tinted with moodTint, MoodGrade on top.
19. (v10) No static characters: every character in every shot has an active `action` (talk / work / weld / saw / hammer / slam / throw / pull / push / walk / run, or idle with talking) on the v10 living rig (breathing, sway, knee flex, head/hair/hat lag). No linear motion: cameras and props move on easeOutCubic / easeInOutCubic / springs / anticipationStrike (motion.ts).
20. (v10) Costume & hat continuity lock: one Look constant per character per video; hair, outfit and headwear (caps, hard hats, glasses) never change or vanish between cuts unless the story shows it happen.
21. English only: all replies, status updates, prompts and rules are strictly English.
