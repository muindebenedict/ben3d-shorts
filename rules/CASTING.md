# CASTING & BRAND CHECK (v7, mandatory before blocking any scene)
**`figures.ts` and `logos.tsx` are a LIVING, GROWING LIBRARY, never a closed list.** The presets already in them are a
starting set, not the cast you are limited to. Any real person or company a script mentions gets researched, drawn as a
recognisable cartoon in the v6 style (white head, tall pill torso, stick legs) or as a clean vector logo, saved into the
registry and pushed, so every future Short can reuse it.
- `engine/src/style/figures.ts`: `FIGURES` presets (+ `roles` / `formerRoles`), `getFigure(name | title)`, `figureForRole("Apple CEO")`, `parseRole`, `figureLook(name, { hardhat | cap | lanyard | chestLogo })`, `figureH`, `figureMood`, `figuresIn(text)`.
- `engine/src/style/logos.tsx`: `BRANDS`, `getBrand`, `drawLogo(ctx, brand, x, y, w, h, { variant, tone })`, `<LogoTexture>`, `<LogoBanner>`, `<NameCard>`, `<LogoHardHat>`, `<LogoBadge>`, `<LogoScreen>`, `<BrandTicker>`, wearables `withHardHat / withCap / withLanyard / withChestLogo`, `brandsIn(text)`, the `<BrandFonts>` gate.
- `engine/src/style/puppet.ts`: the traits every preset is built from (hair silhouettes, brows, eyes/moods, glasses, facial hair, outfits, accessories, build, posture). It grows too.

## Triggers: run this whenever a script mentions
- a real person by NAME (current or historical: "Steve Jobs", "Lisa Su", "Napoleon"), or
- a real person by TITLE / ROLE only: "the CEO of Apple", "Apple's chief executive", "the President of Russia", "Britain's prime minister", "the Fed chair", "the founder of Amazon", "the former CEO of Twitter", or
- a company / brand / product maker that will appear on screen.

## Steps (automatic; never ask the user technical questions)
1. **Scan**: `python3 tools/cast_check.py 02-videos/<name>/script.txt --json 02-videos/<name>/cast.json`. It prints PEOPLE (named + registered), ROLES (title mentions + who the registry thinks holds them), BRANDS, REVIEW (unregistered capitalised names / ALL-CAPS tokens) and WARN (contradictions such as "Apple CEO Tim Cook"). The scanner is a helper, not the judge: also read the script yourself for people it cannot see (lowercase titles, nicknames, pronoun references).
2. **Resolve titles/roles: ALWAYS web-check who holds the role NOW**, even when the registry already has a holder (roles change: Apple's CEO changed from Tim Cook to John Ternus on 2026-09-01). Respect the story's time frame: a historical story uses the holder of that period (`formerRoles`). Update `roles` / `formerRoles` and `verified` in `figures.ts` whenever the web says the holder changed.
3. **Reuse** every registered person/brand as-is: `figureLook()` + `figureH()` + `figureMood()`; logo components for brands. Never hand-draw a one-off version of a real person or logo inside a video file.
4. **Research every person/brand that is not registered** (web search when the session has network; with Limited network use verified knowledge; ask the user for a reference photo ONLY if the person is obscure). Collect the CURRENT signature from recent photos/appearances (last 1-2 years; for historical figures, their iconic era):
   hair (shape, length, parting, colour, greying), face shape, brows, eyes, glasses, facial hair, build/height/posture, iconic outfit and accessories, typical expression.
   Brands: logo geometry, official colours, wordmark casing/typography, mark vs wordmark usage.
5. **Extend `puppet.ts` when the existing traits do not capture the look.** Do not force a person into a generic preset: add the missing hair silhouette, brow/eye/mouth shape (mood), eyewear, facial hair, outfit, accessory or build parameter as a new reusable trait that keeps the v6 proportions (white head ~30 %, pill torso, stick legs, ink outlines). Examples: `brushup` hair + `hairTemple`, `zipshirt` outfit and `beam` mood were added for John Ternus. Log new traits in `rules/ACTION-LIBRARY.md`.
6. **Save** the person at the end of `FIGURES` (id, name, aliases incl. last name, role text, brands, `roles` + `formerRoles` in canonical "<title> of <org>" form, look, mood, scale, signature, `verified` = sources + month/year) and/or the brand at the end of `BRANDS` (vector `parts()` paths + Inter text, no raster downloads; aliases, ticker, colours, hat spec, `verified`).
7. **Check** it reads at a glance: `cd engine && node scripts/stills.mjs "$PWD" FigureHero <out> 1 <index>` (index = position in `FIGURES`, printed by cast_check), `... CastLineup <out> 1 0`, `... BrandSheet <out> 1 0`. Fix until it is recognisable and on-model.
8. **Commit + push** the new/updated presets, logos and puppet traits right away (CLAUDE.md §4), separate from the video, together with `cast.json`. The registry only grows; never delete or overwrite someone, move them to `formerRoles` instead.

## Using them in a video
- Wrap the video root in `<BrandFonts>` (Main.tsx already does) so logo typefaces are loaded before any frame renders.
- People: `<Person p={P} h={figureH("jensen")} look={figureLook("jensen")} f={f} pose={{ mood: figureMood("jensen"), talking: true, gesture: 0.8 }} />`; by title: `getFigure("Apple CEO")` (after the web check in step 2).
- Seated behind a table: lower the billboard (`p.y = -0.55`, `shadow={false}`), hands on the table at IK y = `(tableTop + 0.55) / h` (see `videos/CastCheckV7.tsx` Dinner).
- Brand on a wall/stage: `<LogoBanner kind="led" layout="stack">` for tall 9:16 walls; table: `<NameCard brand name>`; worn: `figureLook(id, { hardhat: "google" })`; screens: `<LogoScreen>` / `<BrandTicker>`.
- Logo tones: `color` on light backgrounds, `colorDark` on dark ones, `white`/`black` for mono.

## Taste & honesty rules
- Editorial caricature only: affectionate, recognisable by silhouette cues. No photoreal faces, no traced photos, no real footage.
- Never show a real person endorsing a product, saying words they did not say as if quoted, or in degrading/sexual/violent humiliation. Satire stays clearly cartoon.
- Logos name the company the script talks about (news/commentary). No fake ads, fake official announcements or fake product packaging.
- Titles are facts that expire: label former holders as former, and keep `verified` dates current.
