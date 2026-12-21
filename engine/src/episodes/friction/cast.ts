// Friction episode cast (Hybrid25D specs). Shared by every act: import FRICTION_CAST and pass it to the Stage.
import type { CharacterSpec } from "../../hybrid25d/spec";
import type { CastDict } from "../../hybrid25d/roles";

export const you: CharacterSpec = { id: "you", name: "You", archetype: "teen",
  colors: { hair: "#4A3026", hairAccent: "#6B4735", iris: "#3A2A22", primary: "#EFB23C", secondary: "#CE9227", pants: "#33415C", shoes: "#F4F2EC", accent: "#2E8C86",
    tones: { primaryFold: "#CE9227", primaryLight: "#F7C964", string: "#FFF6E0", hairFold: "#38231B", brow: "#38231B", shoeAccent: "#2E8C86", sole: "#FFFFFF", backpack: "#2E8C86", packStyle: "brick" } },
  hair: "messy_swept", outfit: { base: "hoodie" }, shoes: "sneaker", defaultProp: "backpack" };
export const sam: CharacterSpec = { id: "sam", name: "Sam", archetype: "teen", heightScale: 0.96,
  colors: { hair: "#2B2126", primary: "#F1E9DA", secondary: "#4F8F5B", pants: "#6B5A4A", shoes: "#C8553F", accent: "#4F8F5B", tones: { glasses: "#2B3A4E" } },
  hair: "curly_full", outfit: { base: "tee", overlays: ["cardigan_vest"] }, shoes: "sneaker", faceDetails: { glasses: "round", marks: ["freckles"] }, defaultProp: "none" };
export const henderson: CharacterSpec = { id: "henderson", name: "Mr. Henderson", archetype: "broad",
  colors: { hair: "#6A5F58", primary: "#DCE6EE", secondary: "#8C3B34", pants: "#5B4E42", shoes: "#4A3226", accent: "#8C3B34", tones: { facialHair: "#5B5049", glasses: "#2B2A2E" } },
  hair: "bald_sides", outfit: { base: "shirt_collared", overlays: ["tie_lanyard"] }, shoes: "loafer", faceDetails: { glasses: "rect", facialHair: "mustache_curved", marks: ["forehead_lines"] }, defaultProp: "none" };

// ---- slots for later acts (not used in Act 1; the looks can still change before they appear) ----
export const devon: CharacterSpec = { id: "devon", name: "Devon", archetype: "teen", heightScale: 1.03,
  colors: { hair: "#231C1E", primary: "#4B6FB5", secondary: "#E9EEF6", pants: "#2E3440", shoes: "#E9E4F0", accent: "#E9EEF6" },
  hair: "short_part", outfit: { base: "sweater" }, shoes: "sneaker", defaultProp: "none" };
export const marcus: CharacterSpec = { id: "marcus", name: "Marcus", archetype: "teen", heightScale: 1.06, // neon-red sneakers are the signature
  colors: { hair: "#1F1A1C", primary: "#3A3F4A", secondary: "#FF2A3D", pants: "#23272F", shoes: "#FF2A3D", accent: "#FF2A3D", tones: { sole: "#FFFFFF", shoeAccent: "#FFFFFF" } },
  hair: "side_sweep", outfit: { base: "tee" }, shoes: "sneaker", defaultProp: "none" };

export const FRICTION_CAST: CastDict = { you, sam, henderson, devon, marcus,
  judge_a: { extra: true, seed: 14, opts: { mute: 0.15 } }, judge_b: { extra: true, seed: 33, opts: { mute: 0.15 } }, judge_c: { extra: true, seed: 52, opts: { mute: 0.15 } },
  screamer: { role: "friend_b" },
  neighbor: { role: "shopkeeper", override: { hair: "curly_full", outfit: { base: "shirt_collared", overlays: [] }, defaultProp: "none" } },
  rider: { role: "barista", override: { outfit: { base: "tee", overlays: [] } } } };
