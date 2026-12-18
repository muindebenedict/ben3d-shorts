// Hybrid25D v1 palette. Characters + hero props: flat fills, 2-tone cel bands, midnight-navy ink.
// The 3D world never gets ink outlines (rules/HYBRID-25D-V1.md).
// v2: INK is a live binding so a v2 comp can switch the whole cast + hero props to the measured reference ink
// (style.ts setH25Style). v1 comps never call it and keep #16223B (pixel-identical).
export const INK_V1 = "#16223B";
export let INK = INK_V1;
export const setInk = (c: string) => { INK = c; };
export const SKIN = "#F8F7F4";
export const SKIN_SHADE = "#E6E1DA";
export const MOUTH_DARK = "#2A1F33";
export const TONGUE = "#D98A8E";
export const BLUSH_PEACH = "#F3B49A";
export const BLUSH_RED = "#EC6A75"; // bright coral-rose (v1.1: was a dark crimson)
export const SWEAT = "#6FB7E8";
export const SPARK = "#FFE9A8";

export const SON = {
  hair: "#1E2B3E", hairBand: "#3A4A63", iris: "#1E2B3E", irisGlow: "#38B2AC",
  hoodie: "#2E9389", hoodieFold: "#22746C", hoodieLight: "#3FA89D", string: "#E8F1EE",
  pants: "#2B3647", pantsFold: "#222B3A", shoeUpper: "#2D3E63", shoeAccent: "#38B2AC", shoeSole: "#F4F4F1", lace: "#F4F4F1",
};
export const MOTHER = {
  hair: "#6E4532", hairFold: "#57351F", clip: "#D96B52", ribbon: "#F2A98B", earring: "#E2895F", earringGold: "#E3B85A",
  iris: "#3A2A22", coat: "#D4754B", coatFold: "#B85E39", coatStitch: "#E79A72", button: "#7A3E22",
  scarf: "#EBB594", scarfPattern: "#D96B52", pants: "#4B3942", pantsFold: "#3C2D35", shoe: "#5A3524", glove: "#F2C744", gloveFold: "#D9A92A",
};
export const FATHER = {
  hair: "#4A5057", hairSilver: "#AEB3B8", glasses: "#1E242D", mustache: "#2A2E35", iris: "#1E242D",
  jacket: "#6D4E3B", jacketFold: "#573D2D", collar: "#3D5A45", innerCollar: "#E8DCC4", pants: "#524B42", pantsFold: "#423C35",
  pouch: "#8A5A36", pouchFold: "#6E4529", boot: "#5A3A24", bootSole: "#2F241C",
};
export const PROP = {
  ball: "#E07A2F", ballSeam: INK, can: "#A9B4BE", canShade: "#8793A0", wrench: "#B8C0C8", wrenchShade: "#8D97A2",
  basket: "#C9965A", basketWeave: "#A87740", water: "#9ED3F2",
};
// world (no ink anywhere): warm golden daylight
export const WORLD = {
  sky: ["#82C3EE", "#C9E7F7", "#FFF1D6"], haze: "#EADCC4", sun: "#FFD597", // v1.1: brighter sky, warmer sun (colour only, zero cost)
  stuccoYellow: "#E8C98E", stuccoCream: "#EBD9B6", stuccoTerra: "#D99A73", stuccoPeach: "#E9B48F",
  shutterSage: "#98BC8C", shutterSlate: "#7B9CBE", roof: "#C4673F", cobble: "#B9AE9C", cobbleDark: "#9C917F",
  courtGreen: "#6E9E78", courtOrange: "#D98B56", line: "#F5F3EA", leaf: ["#5E9A4A", "#4F8740", "#6FAE56", "#7DBA5E"], trunk: "#6E4B33",
  iron: "#2C2C30", terracotta: "#B8623E", wood: "#9A6A43", woodDark: "#6E4A2E", woodLight: "#BC8B5C", concrete: "#B5AEA4",
  truck: "#E3D3B0", truckShade: "#CDBB95", glass: "#3D566E", tire: "#2A2A2D", chrome: "#C9CDD1",
};
