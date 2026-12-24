// "In This CITY, It's FORBIDDEN to Be LATE": the people of this film. Roles live in roles3.ts (brick, bean, nora, okoro, bath_man, bus_driver,
// photographer, half_groom); here are only the looks that belong to this story. The hero keeps the id "you" in every outfit.
import { castPresets } from "../../hybrid25d/characters";
import { castOf, CastDict } from "../../hybrid25d/roles";
import type { CharacterSpec } from "../../hybrid25d/spec";
import type { SpecOverride } from "../../hybrid25d/roles";
const you = castPresets.you as CharacterSpec;
/** Acts 1 and later mornings: duck pajamas, bare feet, no backpack */
export const YOU_PAJAMAS: CharacterSpec = { ...you, colors: { ...you.colors, primary: "#8CC8E8", secondary: "#FFFFFF", pants: "#8CC8E8", shoes: "#F8F7F4", accent: "#FFD84A", tones: { ...you.colors.tones, primaryFold: "#68AAD0", primaryLight: "#B4DEF2", pantsFold: "#68AAD0", pantsCuff: "#FFFFFF", string: "#FFFFFF", sole: "#F8F7F4" } }, outfit: { base: "duck_pajamas" }, shoes: "barefoot", defaultProp: "none" };
/** everyday look (mustard hoodie #EFB23C, dark blue jeans) for the later acts */
export const YOU_HOODIE: CharacterSpec = { ...you, defaultProp: "none" };
/** Wednesday: he sleeps in everything. Mustard hoodie, blue jacket over it, sneakers, backpack */
export const YOU_READY: CharacterSpec = { ...you, id: "you_ready", colors: { ...you.colors, secondary: "#3F74B0", tones: { ...you.colors.tones, secondaryFold: "#2F5A8E" } }, outfit: { base: "hoodie", overlays: ["cardigan"] } };
/** for Nora: clean white shirt, a mustard bow tie, the blue jeans. Barefoot at home, then in the old sneakers */
export const YOU_SHIRT: CharacterSpec = { ...you, id: "you_shirt", colors: { ...you.colors, primary: "#FDFDFB", secondary: "#FFFFFF", tones: { ...you.colors.tones, primaryFold: "#D3DAE8", bow: "#EFB23C" } }, outfit: { base: "shirt_collared", overlays: ["bow_tie"] }, shoes: "barefoot", defaultProp: "none" };
const RUN: CharacterSpec = { ...YOU_SHIRT, id: "you_run", shoes: you.shoes }, FALL: CharacterSpec = { ...RUN, id: "you_fall", colors: { ...RUN.colors, tones: { ...RUN.colors.tones, kneeHole: "#E8788A" } } };
const PJ: SpecOverride = { hat: "santa_hat", outfit: { base: "duck_pajamas", overlays: [] }, shoes: "barefoot", colors: { primary: "#8CC8E8", secondary: "#FFFFFF", pants: "#8CC8E8", shoes: "#F8F7F4", accent: "#FFD84A", hat: "#6FB2DC", tones: { primaryFold: "#68AAD0", primaryLight: "#B4DEF2", pantsFold: "#68AAD0", pantsCuff: "#FFFFFF", string: "#FFFFFF", sole: "#F8F7F4", hatTrim: "#FFFFFF" } } };
export const LATE_CAST: CastDict = { ...castPresets, you: YOU_PAJAMAS, you_hoodie: { ...YOU_HOODIE, id: "you_hoodie" }, you_ready: YOU_READY,
  /** at the beach: swimming shorts, bare chest, a white towel stays in the bag */
  you_swim: { ...you, id: "you_swim", colors: { ...you.colors, primary: "#F8F7F4", secondary: "#F8F7F4", pants: "#EFB23C", shoes: "#F8F7F4", tones: { ...you.colors.tones, primaryFold: "#D9DCE6", pantsFold: "#CE9227", sole: "#F8F7F4", sock: "#F8F7F4" } }, outfit: { base: "bare_chest" }, legs: { shorts: true }, shoes: "barefoot", defaultProp: "none" },
  player_1: { role: "player", override: { archetype: "lanky", hair: "locs", colors: { tones: { number: "4", numberCol: "#FFFFFF", sock: "#E8443A" } } } }, player_2: { role: "player", override: { archetype: "stocky", hair: "buzz", colors: { tones: { number: "1", numberCol: "#FFFFFF", sock: "#E8443A" } }, faceDetails: { facialHair: "stubble" } } }, player_3: { role: "player", override: { hair: "man_bun", colors: { hair: "#B4532E", tones: { number: "11", numberCol: "#FFFFFF", sock: "#E8443A" } } } }, player_4: { role: "player", override: { archetype: "wide", hair: "bald", faceDetails: { facialHair: "beard_full" }, colors: { hair: "#3A2A22", accent: "#22263A", tones: { number: "9", numberCol: "#FFFFFF", sock: "#E8443A" } } } }, player_5: { role: "player", override: { archetype: "petite", hair: "afro", hat: "sweatband", colors: { tones: { number: "23", numberCol: "#FFFFFF", sock: "#E8443A" } } } },
  you_shirt: YOU_SHIRT, you_run: RUN, you_fall: FALL,
  /** woken up in the middle of the road: his cap is on backwards, her cushion stayed on */
  brick_run: { role: "brick", override: { hat: "peaked_back" } }, bean_run: { role: "bean", override: { outfit: { base: "uniform_shirt", overlays: ["clock_badge", "cushion_back"] } } },
  /** Act 5: Brick at home in his own bed (duck pajamas like the hero, a soft night cap), and the bathtub man, who has found his trousers */
  brick_pj: { role: "brick", override: PJ },
  /** the same man lying down: as long as his bed, not longer */
  brick_bed: { role: "brick", override: { heightScale: 1.1, ...PJ } },
  bath_pants: { role: "bath_man", override: { outfit: { base: "bare_chest", overlays: ["suspenders"] }, legs: { shorts: false }, shoes: "loafer", colors: { pants: "#3F5E8C", shoes: "#7A4A2E", tones: { pantsFold: "#2F4870", suspenders: "#D9483A", sole: "#4A2E1E" } } } },
  nora_kid: { role: "nora", override: { archetype: "kid", heightScale: 1.0 } },
  cop_a: { role: "police", override: { archetype: "stocky", hair: "bald_sides" } },
  cop_b: { role: "police", override: { archetype: "lanky", hair: "bob", faceDetails: { glasses: "round" } } } } as CastDict;
export const scaleOf = (id: string) => castOf(id, LATE_CAST).scale;
