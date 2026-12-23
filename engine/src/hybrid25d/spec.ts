// Hybrid25D modular cast: JSON-serializable character specs (paper-doll). A spec names an archetype (proportions + face
// layout), colours, and parts from parts/ (hair, hat, outfit base + overlays, shoes, face details, default prop).
// build.ts compiles a spec into the CastDef the rig draws. Same navy ink, noseless faces and blend cutout for everyone.
import type { HairStyle, HairAccessory } from "./parts/hair";
import type { HatKind } from "./parts/hats";
import type { OutfitBase, OutfitOverlay, ShoeKind } from "./parts/outfits";
import type { PropKind } from "./parts/props";
import type { GlassesKind, FacialHair } from "./parts/face";
import type { HairStyle2, HatKind2 } from "./parts/hair2";
import type { OutfitBase2, OutfitOverlay2 } from "./parts/outfits2";
import type { GlassesKind2, FacialHair2, Mark2 } from "./parts/face2";
import type { Archetype3, HairStyle3, HatKind3, GlassesKind3, FacialHair3, Mark3 } from "./parts/cast3";
import type { OutfitBase3, OutfitOverlay3, ShoeKind3 } from "./parts/outfits3";

export type Archetype = "kid" | "teen" | "adult" | "broad" | "elder" | Archetype3;
export type Mark = "freckles" | "cheek_blush" | "forehead_lines" | "crow_feet";
export type CharacterSpec = {
  id: string; name?: string; archetype: Archetype;
  cardW?: number;                                         // canvas width in px (default 768): only for bodies so wide that a bend would pass the edge of the card
  heightScale?: number; widthScale?: number;               // x archetype height / build width (1 = archetype default)
  colors: {
    face?: string; iris?: string; irisGlow?: string;      // face default #F8F7F4 (ivory)
    hair: string; hairAccent?: string;                     // accent = silver temples / hair band / highlight
    primary: string; secondary: string; pants: string; shoes: string; accent: string; hat?: string;
    tones?: Record<string, string>;                        // exact named overrides (primaryFold, ribbon, brow, glasses, ...)
  };
  hair: HairStyle | HairStyle2 | HairStyle3; hairAccessory?: HairAccessory | HairAccessory[]; hat?: HatKind | HatKind2 | HatKind3;
  outfit: { base: OutfitBase | OutfitBase2 | OutfitBase3; overlays?: (OutfitOverlay | OutfitOverlay2 | OutfitOverlay3)[] }; shoes?: ShoeKind | ShoeKind3;
  legs?: { shorts?: boolean; side?: string };            // shorts = bare shins + socks; side = track stripe down the leg
  faceDetails?: { lashes?: boolean; glasses?: GlassesKind | GlassesKind2 | GlassesKind3; facialHair?: FacialHair | FacialHair2 | FacialHair3; marks?: (Mark | Mark2 | Mark3)[]; earrings?: boolean; browW?: number; eyeR?: number }; // browW / eyeR: x the archetype value
  defaultProp?: PropKind | "none";
};

// ---------- the family (designs locked; v1.1 polish lives in the rig / parts) ----------
export const son: CharacterSpec = {
  id: "son", name: "The Son", archetype: "teen",
  colors: { face: "#F8F7F4", iris: "#1E2B3E", irisGlow: "#38B2AC", hair: "#1E2B3E", hairAccent: "#3A4A63", primary: "#2E9389", secondary: "#22746C",
    pants: "#2B3647", shoes: "#2D3E63", accent: "#38B2AC",
    tones: { primaryFold: "#22746C", primaryLight: "#3FA89D", string: "#E8F1EE", pantsFold: "#222B3A", pantsCuff: "#3A4760", hairFold: "#2C3D57", brow: "#1E2B3E", shoeAccent: "#38B2AC", sole: "#F4F4F1" } },
  hair: "messy_swept", outfit: { base: "hoodie" }, shoes: "sneaker_dial", defaultProp: "basketball",
};
export const mother: CharacterSpec = {
  id: "mother", name: "The Mother", archetype: "adult",
  colors: { face: "#F8F7F4", iris: "#3A2A22", hair: "#6E4532", hairAccent: "#8A5A42", primary: "#D4754B", secondary: "#EBB594", pants: "#4B3942", shoes: "#5A3524", accent: "#D96B52",
    tones: { primaryFold: "#B85E39", primaryLight: "#E79A72", stitch: "#E79A72", button: "#7A3E22", hairFold: "#57351F", brow: "#57351F", pantsFold: "#3C2D35",
      scarf: "#EBB594", scarfPattern: "#D96B52", ribbon: "#F2A98B", clip: "#D96B52", earring: "#E2895F", earringGold: "#E3B85A", cheeks: "#F0A7A0", glove: "#F2C744" } },
  hair: "bun_ribbon", hairAccessory: ["ribbon", "clips"], outfit: { base: "quilted_coat", overlays: ["scarf"] }, shoes: "flat",
  faceDetails: { lashes: true, earrings: true, marks: ["cheek_blush"] }, defaultProp: "watering_can",
};
export const father: CharacterSpec = {
  id: "father", name: "The Father", archetype: "broad",
  colors: { face: "#F8F7F4", iris: "#1E242D", hair: "#4A5057", hairAccent: "#AEB3B8", primary: "#6D4E3B", secondary: "#3D5A45", pants: "#524B42", shoes: "#5A3A24", accent: "#8A5A36",
    tones: { primaryFold: "#573D2D", innerCollar: "#E8DCC4", pantsFold: "#423C35", pouch: "#8A5A36", pouchFold: "#6E4529", brow: "#33383F", glasses: "#1E242D", facialHair: "#2A2E35", bootSole: "#2F241C", button: "#3B2A1F" } },
  hair: "short_part", outfit: { base: "chore_jacket", overlays: ["tool_pouch"] }, shoes: "boot",
  faceDetails: { glasses: "rect", facialHair: "mustache_curved", marks: ["forehead_lines"] }, defaultProp: "wrench",
};
export const FAMILY: Record<string, CharacterSpec> = { son, mother, father };
