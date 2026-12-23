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
/** Wednesday: he sleeps in everything. Mustard hoodie, blue jacket over it, sneakers, backpack */
export const YOU_READY: CharacterSpec = { ...you, id: "you_ready", colors: { ...you.colors, secondary: "#3F74B0", tones: { ...you.colors.tones, secondaryFold: "#2F5A8E" } }, outfit: { base: "hoodie", overlays: ["cardigan"] } };
export const LATE_CAST: CastDict = { ...castPresets, you: YOU_PAJAMAS, you_hoodie: { ...YOU_HOODIE, id: "you_hoodie" }, you_ready: YOU_READY,
  /** at the beach: swimming shorts, bare chest, a white towel stays in the bag */
  you_swim: { ...you, id: "you_swim", colors: { ...you.colors, primary: "#F8F7F4", secondary: "#F8F7F4", pants: "#EFB23C", shoes: "#F8F7F4", tones: { ...you.colors.tones, primaryFold: "#D9DCE6", pantsFold: "#CE9227", sole: "#F8F7F4", sock: "#F8F7F4" } }, outfit: { base: "bare_chest" }, legs: { shorts: true }, shoes: "barefoot", defaultProp: "none" },
  player_1: { role: "player", override: { archetype: "lanky", hair: "locs", colors: { tones: { number: "4", numberCol: "#FFFFFF", sock: "#E8443A" } } } }, player_2: { role: "player", override: { archetype: "stocky", hair: "buzz", colors: { tones: { number: "1", numberCol: "#FFFFFF", sock: "#E8443A" } }, faceDetails: { facialHair: "stubble" } } }, player_3: { role: "player", override: { hair: "man_bun", colors: { hair: "#B4532E", tones: { number: "11", numberCol: "#FFFFFF", sock: "#E8443A" } } } }, player_4: { role: "player", override: { archetype: "wide", hair: "bald", faceDetails: { facialHair: "beard_full" }, colors: { hair: "#3A2A22", accent: "#22263A", tones: { number: "9", numberCol: "#FFFFFF", sock: "#E8443A" } } } }, player_5: { role: "player", override: { archetype: "petite", hair: "afro", hat: "sweatband", colors: { tones: { number: "23", numberCol: "#FFFFFF", sock: "#E8443A" } } } },
  nora_kid: { role: "nora", override: { archetype: "kid", heightScale: 1.0 } },
  cop_a: { role: "police", override: { archetype: "stocky", hair: "bald_sides" } },
  cop_b: { role: "police", override: { archetype: "lanky", hair: "bob", faceDetails: { glasses: "round" } } } } as CastDict;
export const scaleOf = (id: string) => castOf(id, LATE_CAST).scale;
