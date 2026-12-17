// Hybrid25D family cast (compat layer). The designs now live as data in spec.ts (son / mother / father CharacterSpec)
// and compile through build.ts + parts/; this file keeps the v1 names (CAST, SON_CAST, ...) working.
import { buildCast } from "./build";
import { son, mother, father } from "./spec";
import type { CastDef } from "./rig2d";

export const SON_CAST: CastDef = buildCast(son);
export const MOTHER_CAST: CastDef = buildCast(mother);
export const FATHER_CAST: CastDef = buildCast(father);
export const CAST: Record<string, CastDef> = { son: SON_CAST, mother: MOTHER_CAST, father: FATHER_CAST };
export type CastId = string; // any family / role / extra id (see roles.ts castOf)
