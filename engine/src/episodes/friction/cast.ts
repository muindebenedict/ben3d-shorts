// Friction episode cast. The looks live in the shared character library (engine/src/hybrid25d/characters.ts: castPresets), so
// every act and every later video uses the same locked designs. Only episode-specific aliases go here.
import type { CastDict } from "../../hybrid25d/roles";
import { castPresets, crowdPresets } from "../../hybrid25d/characters";

export const FRICTION_CAST: CastDict = { ...castPresets, screamer: { ...crowdPresets.c_ponytail, id: "screamer" } };
