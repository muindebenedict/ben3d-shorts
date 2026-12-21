// Interior light bands of the friction episode (the street uses the stock "day2" band).
import type { LightBand } from "../../hybrid25d/lighting";
const base: LightBand = { sky: ["#BFD9E4", "#DCE9EC", "#F3EEDF"], fog: "#E6E0D0", fogNear: 22, fogFar: 85, sun: "#FFF3DC", sunI: 2.9, hemiSky: "#F0F5F8", hemiGround: "#CDB699", hemiI: 1.6,
  amb: "#FBF7EF", ambI: 0.6, vignette: 0.14, puppetTint: "#ffffff", shadow: 0.5 };
export const GYM_L: LightBand = { ...base, sun: "#FFEFD2" };
export const HALL_L: LightBand = { ...base, hemiSky: "#E6F2F6", sunI: 2.6, fog: "#DFE2DA" };
export const MORNING: LightBand = { ...base, sun: "#FFE2B4", hemiSky: "#E8F1F6", fog: "#E9DDC8", puppetTint: "#FFF8EC", vignette: 0.18 };
export const DAWN: LightBand = { ...MORNING, sunI: 1.5, hemiI: 1.05, hemiSky: "#B9CFE6", amb: "#D9E4F6", grade: { color: "#BFD0EE", alpha: 0.3, blend: "multiply" }, puppetTint: "#EDF2FF" };
export const LOOM: LightBand = { ...GYM_L, grade: { color: "#FFB9A0", alpha: 0.3, blend: "multiply" }, vignette: 0.42 };
