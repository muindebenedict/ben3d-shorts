# Reminders for Acts 2-6 (do before Act 2 is built)

1. **Marcus's sneakers: bright neon red, everywhere.** Must match `kit_check.png` in every pose, back view and close-up.
   Checked 2026-12-21: `castPresets.marcus` already has `shoes: "#FF1F3D"` and the current `cast_lineup.png` draws them red (white toe
   cap and sole). Before Act 2: confirm it again in the new stills, and consider a larger red area so it reads at small size.
2. **Reusable flat 2D cross-section cutaway** (see `docs/ref_style_guide.md`, explainer cutaways). Today there is only the single-purpose
   `cross_section` insert of the v1 showcase; generalise it into a data-driven helper: layers, contact patch, dotted force / sound /
   motion paths, callouts, match-cut from the 3D shot.
3. **Layout checks for that helper and for the sets:** keep clear top margin on wall posters (no text cut by the frame edge), and keep
   stacked dotted arrows clearly apart, with their labels.

## Status after the Act 2 build
- Items 2 and 3 are done: `cutaway` HUD (`engine/src/hybrid25d/cutaway.tsx`) and `scripts/h25-layout-check.mjs`. Reuse both in Acts 3-6.
- Item 1: every Marcus shot uses `castPresets.marcus`; the close-up sole and the cutaway use the same three colours (`#FF1F3D`, `#FFFFFF`, `#FFD9DF`).
- Carry forward: Devon keeps a fading scuff on the forehead side until the end of first period; Sam keeps the dark circles (`mark: tired`) from lunch on; the note says 2:14 a.m.
