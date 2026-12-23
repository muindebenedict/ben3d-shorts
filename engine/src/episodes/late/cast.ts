// "In This CITY, It's FORBIDDEN to Be LATE": the people of this film. Roles live in roles3.ts (brick, bean, nora, okoro, bath_man, bus_driver,
// photographer, half_groom); here are only the looks that belong to this story. The hero keeps the id "you" in every outfit.
import { castPresets } from "../../hybrid25d/characters";
import { castOf, CastDict } from "../../hybrid25d/roles";
import type { CharacterSpec } from "../../hybrid25d/spec";
const you = castPresets.you as CharacterSpec;
/** Acts 1 and later mornings: duck pajamas, bare feet, no backpack */
export const YOU_PAJAMAS: CharacterSpec = { ...you, colors: { ...you.colors, primary: "#8CC8E8", secondary: "#FFFFFF", pants: "#8CC8E8", shoes: "#F8F7F4", accent: "#FFD84A", tones: { ...you.colors.tones, primaryFold: "#68AAD0", primaryLight: "#B4DEF2", pantsFold: "#68AAD0", pantsCuff: "#FFFFFF", string: "#FFFFFF", sole: "#F8F7F4" } }, outfit: { base: "duck_pajamas" }, shoes: "barefoot", defaultProp: "none" };
/** everyday look (mustard hoodie #EFB23C, dark blue jeans) for the later acts */
export const YOU_HOODIE: CharacterSpec = { ...you, defaultProp: "none" };
export const LATE_CAST: CastDict = { ...castPresets, you: YOU_PAJAMAS, you_hoodie: { ...YOU_HOODIE, id: "you_hoodie" },
  nora_kid: { role: "nora", override: { archetype: "kid", heightScale: 1.0 } },
  cop_a: { role: "police", override: { archetype: "stocky", hair: "bald_sides" } },
  cop_b: { role: "police", override: { archetype: "lanky", hair: "bob", faceDetails: { glasses: "round" } } } } as CastDict;
export const scaleOf = (id: string) => castOf(id, LATE_CAST).scale;
