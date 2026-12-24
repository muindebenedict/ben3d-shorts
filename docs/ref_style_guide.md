# Reference style guide (Hybrid25D `style="v2"`)

The craft standard for every Hybrid25D video, distilled from the owner's local `refs/` folder (git-ignored, never uploaded).
Load it before planning shots, casting or dressing a set. **Craft only:** never copy a reference's characters, costumes, logos, signs,
text, places or story. Take the mechanic, then design our own version of it.

## "check ref" (standing rule)
When the owner says "check ref" / "look at the refs" (or drops new files in `refs/` or `ref/` and mentions them):
1. `py tools/ref_scan.py` lists new or changed files, and builds per-video contact sheets + a cut list in `refs/.analysis/` (local only).
2. Open every new screenshot and every `sheet_NN.jpg`; read `shots.txt` for shot lengths and motion.
3. Note what is new: clarity, set and prop detail, crowd, acting, camera, pacing, transitions, FX.
4. Add it to the sections below (merge, do not duplicate; keep old rules unless the new material clearly replaces them) and to the log.
5. Apply it to the current work, then `py tools/ref_scan.py --done` and `--clean`. Do not ask the owner to describe the references.
Never stage `refs/`, `ref/`, frames or sheets. ffmpeg sampling is fine on the laptop; 3D rendering is not (cloud job only).

## 1. Clarity: two materials in one frame
- Characters and the props they hold: flat colour, one even dark violet-navy outline, 1-2 soft inner shade bands. World: textured, lit, never outlined.
- The outline scales with the puppet, so far extras have thin lines and the hero stays the boldest shape.
- The hero owns one saturated colour nobody else wears nearby. Extras sit in muted or different hues, so the eye lands in a fraction of a second.
- Heads are big and near-white, with a cool violet crescent on the shade edge. Keep a mid-tone (never white) behind them.
- Backgrounds soften with distance (blur in close-ups, haze in wides). Ink on extras is lighter with depth.
- A head is one clean shape: hair is a cap with 3-6 drawn strands plus one highlight, never noise.

## 2. World richness
- Three depth layers in every exterior: textured foreground, active midground, landscape (hills, conifers, roofs, snow peaks) fading to sky.
- Windows always show something: sky plus layered trees or hills outside, warm rooms inside. Never a flat fill.
- Buildings: roof tiles that vary in colour, eaves with an underside shadow, shutters, sills with flower boxes, quoins or base stone, drainpipes.
- Foliage is leaf clusters with light tops and dark undersides, on a real branching trunk. Ground has tufts, small flowers, pebbles at path edges.
- Shelves and stalls are full: rows of repeated products in 5-8 colours with price tags. Repetition reads as "stocked".
- Few signs, but big and legible, in thick type on a contrasting board, plus strings of small pennants to lead the eye across the frame.
- Late sun: warm faces, long shadows that cross the ground towards the camera, dappled tree shade. A soft dark pool under every foot, tyre and leg.

## 3. Crowds
- Every visible extra differs from both neighbours in at least three of: hair or hat, top colour, pattern, eyewear or facial hair, height, pose.
- Mix ages and sizes: children to about 65 % height, older adults with grey hair, thick brows and glasses. One or two uniforms or odd outfits per group.
- Stagger rows and heights. Seated rows leave gaps. Nobody stands on a perfect grid.
- A crowd has one shared reaction (cheer, stare, brace), but 3-4 arm poses and random timing.
- Backs matter: foreground backs of heads (plain hair shapes) frame a scene and add depth. A back view shows no face, only hair, collar and bag.
- Keep a clear pocket around the hero; density rises towards the edges and the back.
- Big crowds are cheap: held poses, a tiny offset bob, detail only in the first two rows.

## 4. Acting
- Default face is calm: half-closed lids, one raised brow, small mouth. Shock (tall open eyes, small round mouth, sweat drops) then reads instantly.
- Brows and lids carry the emotion; the mouth is small. One brow up = suspicion, both flat = unimpressed, inner ends up = worry.
- Strong feelings tint the whole head and ramp over about a second (pale pink to coral to red), with hatch marks under the eyes. Never pop the colour on.
- Consequences persist: a mark, spill or torn sleeve from one beat stays in the following beats and fades slowly.
- Age: thin violet lines at the outer eye, under the eye and beside the mouth, heavy lids, paler thick brows, a pin or earring. 6-10 short lines are enough.
- Hands act like human hands (V3 section 4): palm, four real fingers, thumb on the inside, no fist without a reason, elbows that hang, visible grips, a palm out for "stop", a scratch on the head, hands folded on the lap when idle.
- Two people in a shot never mirror each other: one acts, the other listens with a different face.
- Group effort: whole line leans one way, each with a different face and clenched teeth, with dirt under the sliding feet.

## 5. Camera
Measured: dialogue sequence 35 shots in 64 s (median 1.4 s, long holds 4-5 s only for diagrams); chase sequence 9 shots in 31 s (average 3.5 s, camera moving almost all the time).
- **Open high, land low.** Start on a high wide with the whole place and crowd, drop or push past foreground heads and finish on the hero within 2.5 s.
- **Track the walker.** Camera backs up at hero speed, 3/4 view; extras cross between lens and hero, so the frame wipes itself every 1-2 s.
- **Foreground frame.** A seat back, shoulder, cart post or bottle sits large and soft in a corner of most dialogue shots.
- **Insert on the mechanism.** A 1 s low close-up of the wheel, hand, pan or foot that proves the action, cut on movement.
- **High angle to show relations**: who follows whom, the gap in the crowd, long shadows.
- **Low rear angle for power**: camera at tyre height, vehicle filling the top half, smoke and grit at the contact patch.
- **Shot / reverse shot** tightens as the joke builds: two-shot, over-shoulder, face filling 60 % of the frame.
- **Slow push** (3-6 % over the shot) on faces that hold; never a dead-still frame. Dutch tilts only for a real threat.
- Background blur grows with emotional closeness: wide = sharp world, close-up = soft world.

## 6. Pacing and transitions
- Cut on action. A new angle roughly every 1.5-3.5 s; a hold must be earned by a diagram, a reveal or a deadpan stare.
- Rhythm for a gag: set-up wide, insert, reaction, deadpan hold, consequence.
- **Match into the picture:** something covers the lens (object hits face, passer-by crosses, fabric), and the next shot starts inside it.
- **POV hole:** view through a torn edge, visor, tube or keyhole, with only an eye or blurred crowd inside.
- **3D to flat diagram:** cut to the same moment as a clean side-on 2D cross-section inside a wobbly hand-inked frame on a solid field.
- **Memory pop:** one short scene in a different palette (warmer, darker, grainier) for a flashback, then straight back.

## 7. Explaining things
- Cross-sections: same characters, simplified; sound, force or motion as a dotted path that travels, with 3 arc strokes at the receiving end.
- Hero prop close-up: prop large, thumb in frame, soft plain background, the callout beside it.
- Callout: rounded white card, dark outline, small dark tag on top, a dotted leader that ends in a small ring on the exact detail.
- One idea per card. Show the source line first, let the answer type in after about 0.5 s, hold at least 1.5 s.
- For our episodes: dotted arrows for friction (against motion) and pull, a ring at the contact patch, percentages in the tag.

## 8. Props and FX
- Vehicles: smooth rounded body, separate bumper, grille bars, round lamps, mirrors, red hub on a light rim, thick tyres; the driver is visible.
- Two-wheelers: slim curved body, front fender over the wheel, fork, mirrors on stalks, headlight, rack box, clear gap under the step plate.
- Tyre smoke: 4-6 soft grey puffs at the contact patch, streaks behind, a few dark grit dots. Sliding feet push up small dirt mounds.
- Liquids: a thin stream, rising level, then a flat puddle with a thicker rim that follows the surface edge.
- Water jets, flames, steam: soft white or coloured ribbons, thickest at the source, no outline.
- Ropes and straps sag in one clean curve and are striped, so tension can be seen.
- Motion streaks: thin, translucent, tapered, behind the mover. Never across a face, a sign or wall art.

## 9. Engine map
| Rule | Use |
|---|---|
| varied extras, anti-twin rows | `characters.ts` (`crowdPresets`, `makePerson`, `antiTwin`, `crowdRow`) |
| named cast of an episode | `castPresets` in `characters.ts`, one locked `CharacterSpec` per id |
| full bleachers | `gymStands()` (`sets/school/GymA.tsx`) |
| crowd poses | `stand_idle`, `stand_watch`, `sit_bleacher`, `scatter_react`, `walk_pass`, `cheer_hands_up`, `judge_react`, `scared`, `back_view`, `back_cheer` |
| head tint, fading marks | actor `headTint` (`EMO` colours), actor `mark` (`swell`, `scuff`, `bandage`) |
| blush, sweat, sparkles | actor keys `blush`, `glow`, expressions in `EXPR` |
| depth-softened extras | `soft` + `haze` on the `crowd` item or one entry |
| callouts, dotted vectors, cross-section | HUD `callout`, HUD `vectors`, `cross_section` insert |
| foreground wipe, heads in front of the lens | `foregroundWipe()`, or a `back_view` entry near the camera with `soft: 7`, `order: 30` |
| indoor motion streaks | HUD `streaks` with `soft: true` |
| checks | `H25CastLineup` + `H25KitCheck` comps + the `stills-h25-*` cloud job |

## Log
- 2026-12-22: channel study of TOI (20 videos, every frame measured): `docs/studies/toi-2026-12.md`. Its lessons and tools live in kit 3,
  `rules/HYBRID-25D-V3.md`; where the two differ on pacing, kit 3 wins. New channel: `docs/studies/README.md`.
- 2026-12-21: first pass, 19 screenshots + 2 screen recordings (64 s dialogue in a cabin, 31 s street chase). All sections created.
