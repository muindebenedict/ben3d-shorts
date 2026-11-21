# ACTION LIBRARY (what exists; extend and log new entries)
## Implemented in engine/src/style/puppet.ts
- Pose params: mood (smile, grin, laugh, shock, worry, gulp, angry, deadpan), arms (down, up, hold, point, head, chest, box, shrug) + armK blend, nerv (tremble > 0.5, blush, brow twitch), sweat (sliding + flung drops), squash (+stretch/-squash), tilt, lookX, flip, hunch, air, walk phase + speed.
- Outfits: suit(+tie), blazer, leather, hoodie, shirt; hair: short, swept, bob, grey; glasses, badge, hat, shoe colour.
## Implemented patterns in examples/NvidiaDemo.tsx (copy, then adapt)
- Jump-back shock (anticipation squash -> stretch air -> landing squash), analytic stair hops + tumble + slide, walk-to-door-reach-open-walk-through, carrying a box (box follows hand with bob), crowd cheering behind a door with camera flashes, quake (throne shake with decay), counters, calendar circle draw, chart line draw.
## To build the first time they are needed (recipe)
- Throw: wind-up (arm back, squash) -> release at hand position -> projectile parabola p = p0 + v t + g t^2/2, spin, impact reaction.
- Pick up / put down: reach (arms: point to object height), grasp frame, object parented to hand with offset, release with settle.
- Eat / drink: object to mouth along arc, mouth opens (laugh/gulp mouth), chew bob 6 Hz small, swallow = throat dip + eyes close.
- Fight: stance, wind-up, strike with extended arm + stretch, hit-stop 3 frames, target knock-back with squash and tilt, cartoon-safe.
- Farm work: dig (arm arc + tool prop), sow (hand scatter + seed sprites), water (can tilt + droplet particles), growth (scale spring on sprout meshes timed to words), harvest (pull + carry basket).
- Fear / cry / celebrate: cower (hunch + tremble + arms head), tears particles, jump with arms up + confetti.
- Sit / stand: pose with chair contact, hips lower, legs bent (add `sit` leg mode to puppet.ts).
- Day->night: sun/moon on arc meshes + sky gradient plane + directional light colour + window glow; stars as small additive Glow sprites with twinkle; lamp glow turns on at dusk.
Add every new pose/prop here with its pose-param names and the scene where first used.
## Added in nvidia-v4 (engine/src/style/extra.tsx + puppet.ts)
- puppet.ts: `armR` / `armL` IK hand targets ([x, y] in puppet-height units, x from body centre, y from feet) + `armRK` / `armLK` blend. Used for: sipping a mug, lifting a crown off the head, carrying it, pushing a domino, holding press cameras / phones.
- extra.tsx helpers: `Cam` (Catmull-Rom camera path, micro handheld <=0.004, impact shake decaying < 0.5 s, FOV kicks), `camAt`, `FaceGroup` + `hand()` (props that stay glued to a puppet's hand).
- extra.tsx props: Arrow3D, Extrude (any outlined polygon), Domino (pivots on its leading edge; chain rule: next starts when angle = asin(gap/h), rest angle = acos(th/spacing)), Globe, Crown, Throne, SpotCone, Curtain, Lectern, Building (lit windows), StreetLamp, StreetSign, Taxi, Hydrant, Bench, Bin, Barrier, PressCam, ChipStack, Card, Dice, HangLamp, Mug, Stars.
- Patterns in videos/NvidiaV4.tsx: cable snap + falling arrow spearing the floor (parabolic drop + rotation + crack decal + debris arcs); mug released into a ballistic arc then a puddle; crown lift -> carry -> place with settle bounce; domino chain + winding small chain + hinged sign flipping up; 240 Hz crown physics sliding off a shaking throne and bouncing on a sphere; whip transition (translateX + blur).
## Added in men-vanish (engine/src/style/extra2.tsx + puppet.ts)
- puppet.ts Look: `lashes` (women), `hair: "long" | "pony"` (with lag/secondary motion), `headset` (ear-cup colour + mic boom), `mask` (surgical), outfits `labcoat` (pockets + pens), `scrubs`.
- puppet.ts Pose: `vanish` 0..1 = cartoon vanish (zips thin + up + fades; >=1 draws nothing). Pair with `Poof` at chest height ~0.15 s after start and turn the shadow off past 0.6.
- extra2.tsx perf helpers: `SPlane` (texture drawn ONCE, cached by key), `GlowS` (cached glow sprite, animate opacity only), `DustS`, `staticTex`. Use these instead of CanvasPlane/Glow for anything that does not change per frame.
- extra2.tsx props: Poof, Bubble (types out, can freeze mid-word with red cursor), Ring (torus: steering wheels, headsets), ClockFace (any h:m), Tree, Fountain, Pigeon (flap), Briefcase, Newspaper, Car (open-top, seats, steering wheel `steer`, wheel spin, air freshener, glass windshield), Truck (painted cargo side), Plane (cockpit window canvas with pilot that can vanish), Cloud, Pylon, Wire (sagging cable with wobble), Spark, TrafficLight (can die), ORLamp, IVStand, GableHouse (Copenhagen gables), Boat, Bike, Vial (clear glass + liquid), Freezer (hinged door, shelves of vials, display), Balance + panPos (pans stay level), GoldBar, Cradle (hood + rockers, cheap far version), BlockS (static-texture building).
- Patterns in videos/MenVanish.tsx: mass vanish with dropped props (each prop's world position taken at the drop frame via toWorld, then ballistic `drop()`), newspaper flutter fall, briefcase tip-over with bounce easing, vertical crane through a stacked diorama, coasting cars `v0(1-e^-kt)/k` + lane drift + rail scrape, braking convoy `v(te-t)^2/2T`, counter roll-down, bending beam made of N segments on a deflection curve with labels/hands following it, hands that track a moving handle (`toLocal` world->puppet IK target), fly-through a real window hole, vial carried along an arc onto a moving pan, gold bars flung when the pan stops, light-pulse ring lighting a field of objects by distance.
## Added in v6 (character redesign; engine/src/style/puppet.ts, kit.tsx, extra2.tsx)
- New proportions + white heads + dot/half-lid eyes + thick brows + stick feet (see STYLE-SPEC). IK contract unchanged (`armR`/`armL` in billboard-height units, feet at canvas 0.983 H), so all older scenes/props stay aligned.
- Pose: `talking` (mouth shapes, nods, head tilt, brow lifts), `blink` (default on, ~0.35/s, desynced per character via `seed`), new moods `smirk`, `focus`, `sad`.
- Look: outfits `uniform`, `vest`, `tunic`; `belt`, `pattern` (plaid|quilt|stripes) + `patternColor`, `mustache`, `headColor`, hair `messy`, `hatStyle` (dome|brim|cap|hardhat|headband|chef) + `hatBand`.
- kit.tsx: `PERSON_H`, `CHAR_FRAC`, `DOOR_H`, `DESK_H`, `charHeight`, `hForHeight`, `doorFor`, `heroDist`, `frameChar`. Billboard canvas raised to 640x960 for sharp hero shots.
- extra2.tsx: `HandGrip` (fingers over a held prop), `Wrench`, `DeskLamp`, `Loaf`.
- videos/StyleCheckV6.tsx: `StyleV6` (3 reference-comparison stills) and `PuppetLineup` (all faces/outfits) compositions.
