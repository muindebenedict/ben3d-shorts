# CASTING & BRAND CHECK (v7, mandatory before blocking any scene)
Real people and real companies in a script are drawn as recognisable cartoons in the v6 style (white head, tall pill torso,
stick legs) and as clean vector logos inside the 3D world. Two growing registries hold them:
- `engine/src/style/figures.ts`: `FIGURES` presets, `getFigure(name)`, `figureLook(name, { hardhat | cap | lanyard | chestLogo })`, `figureH(name)`, `figureMood(name)`, `figuresIn(text)`.
- `engine/src/style/logos.tsx`: `BRANDS`, `getBrand(name)`, `drawLogo(ctx, brand, x, y, w, h, { variant, tone })`, `<LogoTexture>`, `<LogoBanner>`, `<NameCard>`, `<LogoHardHat>`, `<LogoBadge>`, `<LogoScreen>`, `<BrandTicker>`, wearables `withHardHat / withCap / withLanyard / withChestLogo`, `brandsIn(text)`, and the `<BrandFonts>` gate.

## Steps (do them automatically, no questions to the user)
1. Scan: `python3 tools/cast_check.py 02-videos/<name>/script.txt --json 02-videos/<name>/cast.json`.
   It lists PEOPLE and BRANDS already registered and a REVIEW list of unregistered capitalised names / ALL-CAPS tokens.
2. Reuse: every registered person or brand is used as-is: `figureLook()` + `figureH()` + `figureMood()` for people, logo components for brands. Never hand-draw a second version in a video file.
3. Grow the registry for every REVIEW item that is a real public person or a company/brand that will appear on screen (ignore places, months and generic words):
   - Network available (check with one quick web search): verify the CURRENT visual signature: hair shape + colour, eyewear, facial hair, build/posture, iconic outfit/accessories. For brands: logo geometry, official colours, wordmark typography and casing. Prefer official brand pages and recent photos/news (last 1-2 years).
   - Limited network: use verified knowledge. Ask the user for a reference photo ONLY when the person is obscure (not a well-known public figure).
   - Add the person at the end of `FIGURES` (id, name, aliases incl. last name, role, brands, look, mood, scale, signature, verified = source + month/year).
     Build ONLY from puppet traits (hair silhouettes, glasses, beard, outfit, chain/pin/lanyard/hats, bodyScale, posture, headW/headH, eyeScale). Add a new puppet trait when a signature cue is missing, keeping v6 proportions.
   - Add the brand at the end of `BRANDS` with vector `parts()` (paths + Inter text, no raster downloads), aliases, ticker, primary/light/dark colours, hat spec and `verified`.
   - Check it: `cd engine && node scripts/stills.mjs "$PWD" CastLineup <out> 1 0` and `... BrandSheet <out> 1 0`, look at the PNGs, fix until it reads at a glance.
4. Commit + push the new presets/logos right away (CLAUDE.md §4), separate from the video, so the repo remembers them for every future Short.

## Using them in a video
- Wrap the video root in `<BrandFonts>` (Main.tsx already does) so logo typefaces are loaded before any frame renders.
- People: `<Person p={P} h={figureH("jensen")} look={figureLook("jensen")} f={f} pose={{ mood: figureMood("jensen"), talking: true, gesture: 0.8 }} />`.
- Seated behind a table: lower the billboard (`p.y = -0.55`, `shadow={false}`), hands on the table at IK y = `(tableTop + 0.55) / h` (see `videos/CastCheckV7.tsx` Dinner).
- Brand on a wall/stage: `<LogoBanner kind="led" layout="stack">` for tall 9:16 walls; table: `<NameCard brand name>`; worn: `figureLook(id, { hardhat: "google" })`; screens: `<LogoScreen>` / `<BrandTicker>`.
- Logo tones: `color` on light backgrounds, `colorDark` on dark ones, `white`/`black` for mono.

## Taste & honesty rules
- Editorial caricature only: affectionate, recognisable by silhouette cues. No photoreal faces, no traced photos, no real footage.
- Never show a real person endorsing a product, saying words they did not say as if quoted, or in degrading/sexual/violent humiliation. Satire stays clearly cartoon.
- Logos are used to name the company the script talks about (news/commentary). Do not invent fake ads, fake official announcements or fake product packaging.
- If a person's look changed recently, prefer the current look and note the date in `verified`.
