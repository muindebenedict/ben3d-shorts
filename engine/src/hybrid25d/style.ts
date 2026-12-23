// Hybrid25D style switch. "v1" = the v1.5 look (default: Hybrid25D16x9 / 9x16 stay pixel-identical). "v2" = the measured
// reference grammar (rules/HYBRID-25D-V2-AUDIT.md): indigo-violet ink, smaller head share (~31 % teen / ~27 % adult instead
// of 38 % / 35 %), a soft cool crescent on the shadow side of every head, warmer cheek glow. Call setH25Style("v2") at the
// top of a v2 video root (before any puppet draws); one style per render (Remotion renders one composition per page).
import { setInk, INK_V1 } from "./palette";

export type H25Style = "v1" | "v2";
export const INK_V2 = "#271B52";        // measured: daylight ink median #221834 (incl. dark shadow pixels), close-up line #2D1E59
export type StyleTokens = {
  name: H25Style; ink: string;
  headShare: number;                   // head height multiplier (1 = archetype default); v2 0.82 -> teen 38 % -> 31 %
  headWidth: number;                   // head width multiplier (keeps the oval ratio close to the reference)
  crescent: number;                    // 0..1 strength of the cool shadow-side crescent on heads (0 = flat v1 head)
  crescentColor: string;               // lavender-grey shade of the white heads (reference #D3CED6 / #DCD6E6 band)
  rimGlow: number;                     // 0..1 soft halo behind puppets in dark lighting bands (Stage)
  hands?: number;                      // 1 = human hands (hands4.ts): on with fluid, so finished films keep their old hands
  fluid?: number;                      // 1 = fluid3.ts motion layer: curved back, soft limbs, overlapping parts (opt-in Stage prop)
  polish?: number;                     // 0..1 episode close-up polish (opt-in Stage prop): bolder ink, crease bands, crisp crescent, sharper eyes
};
const V1: StyleTokens = { name: "v1", ink: INK_V1, headShare: 1, headWidth: 1, crescent: 0, crescentColor: "#DAD5E3", rimGlow: 0 };
const V2: StyleTokens = { name: "v2", ink: INK_V2, headShare: 0.82, headWidth: 0.84, crescent: 0.75, crescentColor: "#D6D0E4", rimGlow: 1 };
export let STYLE: StyleTokens = V1;
const V2P: StyleTokens = { ...V2, crescent: 0.95, crescentColor: "#BDB6D8", polish: 1 };
const V2F: StyleTokens = { ...V2P, fluid: 1, hands: 1 }, V2H: StyleTokens = { ...V2P, hands: 1 };
export const setH25Style = (s: H25Style, polish = false, fluid = false, hands = fluid) => { STYLE = s === "v2" ? (fluid ? V2F : hands ? V2H : polish ? V2P : V2) : V1; setInk(STYLE.ink); };
