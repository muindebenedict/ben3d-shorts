// Light bands of the friction episode: warm afternoon key from the upper left, cool sky fill in the shadows (toy look).
import type { LightBand } from "../../hybrid25d/lighting";
const base: LightBand = { sky: ["#7DBDF0", "#C2E3F7", "#FBF1DC"], fog: "#D9E4EC", fogNear: 15, fogFar: 70, sun: "#FFE6BE", sunI: 3.5, hemiSky: "#BCD4F4", hemiGround: "#C9A98A", hemiI: 1.75,
  amb: "#DCE4FA", ambI: 0.55, vignette: 0.12, puppetTint: "#ffffff", shadow: 0.52, sunDir: [-0.5, 0.68, 0.54] };
// outdoors: stronger key, deeper cool shade, blue haze that lets the ink cast pop
export const STREET_L: LightBand = { ...base, sky: ["#58AEEF", "#9BD3F7", "#E6F3F6"], fog: "#CFE3F2", fogNear: 16, fogFar: 92, sun: "#FFE0AE", sunI: 4.1, hemiSky: "#A6C6F6", hemiGround: "#B79C7E", hemiI: 1.3, ambI: 0.34, vignette: 0.16, shadow: 0.6 };
export const GYM_L: LightBand = { ...base, sun: "#FFE4B8", fog: "#DDE2EA" };
export const HALL_L: LightBand = { ...base, sunI: 3.2, hemiSky: "#C2DAF2", fog: "#D3E2E6", fogNear: 13, fogFar: 60 };
export const MORNING: LightBand = { ...base, sun: "#FFD8A0", hemiSky: "#C6D8F6", fog: "#E6DDD6", puppetTint: "#FFFAF1", vignette: 0.15 };
export const DAWN: LightBand = { ...MORNING, sunI: 1.7, hemiI: 1.25, hemiSky: "#B9CFE6", amb: "#D9E4F6", grade: { color: "#BFD0EE", alpha: 0.3, blend: "multiply" }, puppetTint: "#EDF2FF" };
export const LOOM: LightBand = { ...GYM_L, grade: { color: "#FFB9A0", alpha: 0.3, blend: "multiply" }, vignette: 0.42 };
