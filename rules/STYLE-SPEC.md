# STYLE SPEC (from reference forensics; MEASURED = measured, EST = estimated from frames)
- Format (MEASURED): 720x1280 vertical, 30 fps, ~60 s reference, loudness -14 LUFS, ~35% of time continuous camera motion, scene changes every 4-8 s via 0.2-0.3 s ghost dissolve (EST).
- Palette (MEASURED, reference): teal/green #6b9386, sky blue #849dcc, royal blue #264dba, navy #172353, cream/skin #ceb5a3, off-white #e8e7e9. Saturation 0.43, brightness 0.54. We push saturation +30% (done by the CSS grade).
- Characters (v6, matched to the user's 4 reference frames; implemented in engine/src/style/puppet.ts):
  - Proportions of the drawn character height T (feet -> top of head): HEAD 30 % (crisp white oval, 1.1x wider than tall, bold ink outline ~1.3 % T, soft cool inner-edge shading, sits straight on the torso, no neck) · TORSO a tall rounded capsule ~35 % visible (top tucked under the head; width ~0.23 T, taller than wide; vertical highlight stripe on the left, shade on the right) · LEGS 37 % (~1.05x torso), slim slightly curved dark sticks ending in simple angled stick FEET (no shoes) · ARMS slim dark sticks with small rounded dark hands, drawn in front of the torso.
  - Faces: compact solid dark dot eyes or half-lid eyes (no white rings except the "shock" mood), thick short brows that carry the emotion, punchy mouths. Moods: smile, grin (gritted teeth), laugh, shock, deadpan, worry, sad, gulp, angry (gritted), smirk (one brow up, half lids, lopsided smile), focus (half lids + tongue out).
  - Talking: `talking: true` cycles open/closed/"o"/teeth mouth shapes (~9 per s), nods and tilts the head, lifts the brows on emphasis; natural blinks ~0.35/s for everyone (`blink: false` to stop).
  - Outfits on the capsule: shirt, suit(+tie), blazer, leather, hoodie, labcoat, scrubs, uniform (pockets, star badge, belt), vest (+ any pattern), tunic (quilted + belt); options belt, pattern plaid|quilt|stripes, badge, mustache. Hair: short, messy, swept, bob, long, pony, grey, none (+ lashes for women). Hats: dome, brim, cap, hardhat, headband, chef. Glasses, headset, mask.
  - Heads are white for every character (the reference look); `headColor` can tint one if a story needs it.
- World (EST): 3D toon environments: tiled/brick/wood walls with ink grout lines, textured floors, props with readable signage, strong wide-angle perspective (fov ~60-65), colour world per scene (wood-orange / office blue-white / green tile / dusk blue), light shafts and glow.
- Camera (EST): continuous slow dolly/push/orbit, slight roll (+-3 deg), low/high angles, follow shots on travel; hard accent only on key facts.
- Captions (EST): 1-3 words, white extra-bold rounded sans, black outline/shadow, ~65-70% of height, pop per word, no highlight colour.
- Audio (MEASURED): ~200 onsets/min including speech; SFX are light accents under the voice.
- Transitions used: ghost dissolve (default), zoom-in, white flash (for shocks). Add whip/match-cut/wipe variants as needed for variety.

## World scale & framing (v6, constants in engine/src/style/kit.tsx)
- `h` passed to Person is the BILLBOARD height; the drawn character is `charHeight(h) = 0.898 h`. Default `PERSON_H = 3.75` -> character 3.37 units.
- Doors: `DOOR_H = 4.2` -> an adult stands 75–85 % of the door (default 80 %). Use `doorFor(h)` if a scene uses a non-default h. Never shrink people to fit a set; build the set to the people.
- Desks/counters: top at `DESK_H = 1.1` (hips are at 1.25) -> a character behind a desk shows torso + head above it; hands on the desk = IK y `DESK_H / h`.
- Shot sizes (vertical 9:16): hero/medium = character fills 60–75 % of frame height (`heroDist(h, fov, 0.68)`, `frameChar(p, h, fov, fill, yaw)`), full-body with set context (doorway, building) = 55–62 %, wide establishing = 25–40 %. Look target ~0.5 of character height so the head sits in the upper third and the caption (69 %) lands on legs/lower torso, like the reference frames.
- Held props: place with `FaceGroup` + `extra.hand(h, tgt)`; add `extra2.HandGrip` at the same targets (dz in front of the prop) so the fingers read OVER the prop.
- Reference check stills: `node scripts/stills.mjs "$PWD" StyleV6 <out> 1 0,1,2` (hero + prop, doorway scale, behind a desk) and `PuppetLineup` (every mood/outfit/hair/hat).
