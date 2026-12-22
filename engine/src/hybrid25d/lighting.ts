// Hybrid25D v2 lighting bands: one preset = sky gradient + fog + key (sun/moon) + hemisphere fill + ambient + a flat
// screen grade + the tint the flat puppets take from the scene + their shadow strength + a rim halo colour for dark bands.
// Values were set from the measured reference grades (rules/HYBRID-25D-V2-AUDIT.md "Lighting bands": mean saturation,
// value, warm index and the 6-colour palettes per scene type). No extra lights or passes: the same 3 lights as v1.
export type LightBand = {
  sky: [string, string, string]; fog: string; fogNear: number; fogFar: number;
  sun: string; sunI: number; hemiSky: string; hemiGround: string; hemiI: number; amb: string; ambI: number;
  grade?: { color: string; alpha: number; blend: "multiply" | "screen" | "soft-light" }; vignette: number;
  puppetTint: string; shadow: number; rim?: string;
  sunDir?: [number, number, number]; // towards the light (default: runtime SUN)
};
export type BandId = "day" | "day2" | "golden" | "overcast_rain" | "night_blue" | "warm_interior" | "cctv" | "underwater" | "abyss" | "biolum";
export const LIGHT: Record<BandId, LightBand> = {
  // v1 daylight (unchanged numbers): sat ~0.37, val ~0.71, warm +5 (reference action/daylight clips)
  day: { sky: ["#82C3EE", "#C9E7F7", "#FFF1D6"], fog: "#EADCC4", fogNear: 22, fogFar: 95, sun: "#FFD597", sunI: 2.3, hemiSky: "#DCEBF2", hemiGround: "#C9A57A", hemiI: 1.2, amb: "#FFF4E2", ambI: 0.35, vignette: 0.28, puppetTint: "#ffffff", shadow: 0.54 },
  // v2 daylight (polish 1, measured): brighter + cooler than v1 (ref val 0.71 / warm +25 / key:fill ~2.6 vs v1 0.56 / +40 / 1.5):
  // a whiter, stronger sun, less hemisphere + ambient fill so lit and shaded planes separate
  day2: { sky: ["#6FB6EC", "#BFE2F7", "#F4F2E6"], fog: "#E2DED2", fogNear: 24, fogFar: 100, sun: "#FFF0D6", sunI: 3.1, hemiSky: "#E4F0F6", hemiGround: "#B9A184", hemiI: 0.95, amb: "#F4F6FA", ambI: 0.22,
    vignette: 0.24, puppetTint: "#ffffff", shadow: 0.62 },
  // late sun (penalty clip): long warm key, hazy horizon, sat ~0.41
  golden: { sky: ["#7FA9D8", "#F4C890", "#FFE2B8"], fog: "#F1CFA6", fogNear: 18, fogFar: 85, sun: "#FFC283", sunI: 2.8, hemiSky: "#FFE6C8", hemiGround: "#A87650", hemiI: 0.9, amb: "#FFEFD9", ambI: 0.24,
    grade: { color: "#FFE2C0", alpha: 0.1, blend: "multiply" }, vignette: 0.32, puppetTint: "#FFF1DF", shadow: 0.6 },
  // rain alley: desaturated cool grey-green, val ~0.42, soft shadows
  overcast_rain: { sky: ["#6F7E86", "#97A4A9", "#B9C1C1"], fog: "#8C989B", fogNear: 9, fogFar: 60, sun: "#C8D2D6", sunI: 1.0, hemiSky: "#B1C2CA", hemiGround: "#5A625D", hemiI: 1.15, amb: "#DCE6EA", ambI: 0.35,
    grade: { color: "#9FB3B8", alpha: 0.18, blend: "multiply" }, vignette: 0.36, puppetTint: "#DDE4E8", shadow: 0.3 },
  // moonlit interior / street: val ~0.37, blue key, warm practicals come from the set
  night_blue: { sky: ["#13224A", "#243A6A", "#3A5488"], fog: "#2A3A63", fogNear: 12, fogFar: 75, sun: "#B4C6F4", sunI: 1.35, hemiSky: "#7088C8", hemiGround: "#232C4E", hemiI: 1.2, amb: "#AEBEFF", ambI: 0.38,
    grade: { color: "#5468A6", alpha: 0.22, blend: "multiply" }, vignette: 0.42, puppetTint: "#BFCBF2", shadow: 0.42, rim: "#8EA6FF" },
  // lamp-lit room (studio clip): warm +42, sat ~0.55, val ~0.48
  warm_interior: { sky: ["#6B4A33", "#9C6C46", "#C99466"], fog: "#7B5236", fogNear: 12, fogFar: 60, sun: "#FFBA74", sunI: 1.7, hemiSky: "#FFD3A2", hemiGround: "#6A3B22", hemiI: 0.95, amb: "#FFE0BA", ambI: 0.35,
    grade: { color: "#FFC68C", alpha: 0.16, blend: "multiply" }, vignette: 0.4, puppetTint: "#FFE9CF", shadow: 0.5 },
  // security-camera footage: teal, sat ~0.35, val ~0.37 (pair with the CCTV frame overlay)
  cctv: { sky: ["#4E6266", "#6E8488", "#8EA3A5"], fog: "#5F7578", fogNear: 10, fogFar: 55, sun: "#D4E2E2", sunI: 1.1, hemiSky: "#A9BFC0", hemiGround: "#3C4A4C", hemiI: 1.1, amb: "#D9E7E7", ambI: 0.35,
    grade: { color: "#7FA2A4", alpha: 0.28, blend: "multiply" }, vignette: 0.3, puppetTint: "#D3DFDF", shadow: 0.35 },
  // shallow water / pool: warm -65, sat ~0.53, val ~0.89, bright cyan
  underwater: { sky: ["#1677CF", "#46ACEE", "#8ED6FA"], fog: "#3D9CDD", fogNear: 3, fogFar: 32, sun: "#C2EDFF", sunI: 2.0, hemiSky: "#A2E4FF", hemiGround: "#195AA0", hemiI: 1.2, amb: "#CFF2FF", ambI: 0.4,
    grade: { color: "#5DB9F3", alpha: 0.12, blend: "multiply" }, vignette: 0.3, puppetTint: "#D9F1FF", shadow: 0.25 },
  // deep water: val ~0.31, sat ~0.66, near-black navy; white heads go periwinkle with a halo (reference abyss clip)
  abyss: { sky: ["#000413", "#020A22", "#041640"], fog: "#020A22", fogNear: 2.5, fogFar: 22, sun: "#5574DA", sunI: 0.7, hemiSky: "#3B56BA", hemiGround: "#00020C", hemiI: 0.7, amb: "#6F86E6", ambI: 0.16,
    grade: { color: "#16245E", alpha: 0.22, blend: "multiply" }, vignette: 0.55, puppetTint: "#93A6F2", shadow: 0.15, rim: "#6F8CFF" },
  // bioluminescent dark: val ~0.24, the light comes from the FX layer
  biolum: { sky: ["#00030C", "#01071A", "#031033"], fog: "#01040E", fogNear: 2, fogFar: 18, sun: "#4C66C8", sunI: 0.5, hemiSky: "#2E47A0", hemiGround: "#000108", hemiI: 0.55, amb: "#5F7BE0", ambI: 0.12,
    grade: { color: "#0E1A4A", alpha: 0.25, blend: "multiply" }, vignette: 0.6, puppetTint: "#9DAAF0", shadow: 0.1, rim: "#7FE6FF" },
};
export const bandOf = (b?: BandId | LightBand): LightBand => (typeof b === "string" ? LIGHT[b] : b ?? LIGHT.day);
