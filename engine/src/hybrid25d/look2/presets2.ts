// Look v2 switches and moods. `lookV2` is false everywhere by default; `true` = the everyday look below; an object turns single parts on or off.
import { mixHex } from "../draw";
import type { LightBand } from "../lighting";
import { LIGHT } from "../lighting";
import type { Card2 } from "./card2";
import type { Lamp2 } from "./world2";

/** the light on a flat figure that belongs to a world mood */
export type Face2 = { face: string /* whole figure in the light */; shade: string /* rim and hair shadow */; cast: string /* standing in a shadow */; bodyShade: string };
export type Mood2Def = { band: LightBand; face: Face2; lamps: number /* boost of the lamps of the set, 0 = off */; fogMax: number; fogLen: number /* m */; sat: number; lift: number; exposure: number; bloom: number; env: number; rim: number; fogAt?: number /* fog starts at this share of the way to what the camera looks at, whatever the shot */; silhouette?: number /* 0..1 figures as dark slate shapes */ };
export type Mood2Id = "cityDay" | "golden" | "street" | "roomNight" | "foggy" | "silhouette";
const dir = (el: number, az: number): [number, number, number] => { const e = (el * Math.PI) / 180, a = (az * Math.PI) / 180; return [-Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)]; }; // az: 0 = from the left, 90 = from behind the camera
const D = LIGHT.day2, N = LIGHT.night_blue;
export const MOODS2: Record<Exclude<Mood2Id, "golden">, Mood2Def> = { // golden is not a light of its own: see `warmer`
  cityDay: { band: { ...D, sky: ["#5E9FE6", "#A9CBF0", "#DCE7F6"], fog: "#A9BEDF", fogNear: 110, fogFar: 620, sun: "#FFD6C6", sunI: 5.0, hemiSky: "#BCD0FF", hemiGround: "#B7A48E", hemiI: 1.15, amb: "#94A1FF", ambI: 0.32, vignette: 0.05, puppetTint: "#FFFFFF", shadow: 0.6, sunDir: dir(41, 38) },
    face: { face: "#FFFFFF", shade: "#CFC8E6", cast: "#A9A6D6", bodyShade: "#2A2A6A" }, lamps: 0, fogMax: 0.85, fogLen: 420, sat: 1.04, lift: 0.012, exposure: 0.62, bloom: 0.35, env: 0.5, rim: 0.12 },
  street: { band: { ...N, sky: ["#0A1036", "#1D2A66", "#4A4F92"], fog: "#232C5E", fogNear: 14, fogFar: 90, sun: "#8090E8", sunI: 0.84, hemiSky: "#6C7CD6", hemiGround: "#2E2850", hemiI: 0.95, amb: "#8C92E0", ambI: 0.5, grade: undefined, vignette: 0.32, puppetTint: "#FBE3C2", shadow: 0.45, sunDir: dir(48, 60) },
    face: { face: "#FBE3C2", shade: "#8F8BBB", cast: "#7C79B4", bodyShade: "#20205A" }, lamps: 5.03, fogMax: 0.82, fogLen: 34, sat: 1.02, lift: 0.024, exposure: 0.72, bloom: 0.85, env: 0.6, rim: 0.3 },
  roomNight: { band: { ...N, sky: ["#0E1640", "#22306A", "#33447E"], fog: "#1C2450", fogNear: 14, fogFar: 80, sun: "#7F96FF", sunI: 0.58, hemiSky: "#6E78CC", hemiGround: "#3A2A4A", hemiI: 0.95, amb: "#9A92D8", ambI: 0.5, grade: undefined, vignette: 0.32, puppetTint: "#FCF2EA", shadow: 0.42 },
    face: { face: "#FCF2EA", shade: "#B4A8D2", cast: "#8E84C0", bodyShade: "#1C1F66" }, lamps: 5.21, fogMax: 0.5, fogLen: 60, sat: 1.02, lift: 0.024, exposure: 0.74, bloom: 0.75, env: 0.5, rim: 0.26 },
  foggy: { band: { ...LIGHT.overcast_rain, sky: ["#93A2AE", "#B4C0C6", "#CBD2D3"], fog: "#B7C1C5", fogNear: 9, fogFar: 40, sun: "#E2E6E4", sunI: 1.5, hemiSky: "#C4D0D8", hemiGround: "#7A7E7E", hemiI: 1.5, amb: "#D4DCE0", ambI: 0.5, grade: undefined, vignette: 0.24, puppetTint: "#E4EAEC", shadow: 0.24 },
    face: { face: "#E4EAEC", shade: "#A9B4C0", cast: "#96A2B0", bodyShade: "#3A4656" }, lamps: 1.5, fogMax: 0.93, fogLen: 8, fogAt: 0.85, sat: 0.94, lift: 0.01, exposure: 0.82, bloom: 0.6, env: 0.4, rim: 0.1 },
  silhouette: { band: { ...LIGHT.overcast_rain, sky: ["#8794A2", "#B9C3C8", "#E2E4DE"], fog: "#C3CBCD", fogNear: 3, fogFar: 26, sun: "#F2EEE0", sunI: 0.25, hemiSky: "#7E8C9A", hemiGround: "#3A424C", hemiI: 0.3, amb: "#8E9AA8", ambI: 0.12, grade: undefined, vignette: 0.34, puppetTint: "#FFFFFF", shadow: 0.2, sunDir: [0.1, 0.35, -1] },
    face: { face: "#3E4A58", shade: "#2C3644", cast: "#2C3644", bodyShade: "#1E2630" }, lamps: 0.8, fogMax: 0.95, fogLen: 6, fogAt: 0.92, sat: 0.7, lift: 0, exposure: 0.85, bloom: 0.8, env: 0.3, rim: 0.05, silhouette: 0.86 },
};
const lum = (c: string) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); return 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]; };
const nightOf = (b: LightBand) => Math.max(0, Math.min(1, (0.42 - lum(b.sky[0])) / 0.25));
/** the old fog was a straight ramp on the finished picture, the new one mixes light: a bright haze needs a much longer ramp to look the same */
export const fogLenOf = (b: LightBand, near: number, far: number) => Math.max(4, (far - near) * (2.3 - 1.1 * nightOf(b)));
/** no mood named: the shot keeps its own light band, the new shader reads the rest from it */
export const moodOfBand = (b: LightBand, interior?: boolean): Mood2Def => { const night = nightOf(b); return { band: b, face: { face: b.puppetTint, shade: mixHex(b.puppetTint, b.hemiSky, 0.55), cast: mixHex(b.puppetTint, b.hemiSky, 0.6), bodyShade: mixHex("#241C50", b.hemiSky, 0.12) },
  lamps: interior && night < 0.5 ? 0 : 2.2 * night, fogMax: 0.9, fogLen: fogLenOf(b, b.fogNear, b.fogFar), sat: 1.03, lift: 0.012 + 0.012 * night, exposure: 0.74 - 0.04 * night, bloom: 0.35 + 0.35 * night, env: 0.45, rim: 0.1 + 0.12 * night }; };
/** golden: the light of the shot itself with a breath of warmth, never brighter. A strong low sun was tried and rejected (the user, 25 Dec 2026): it burned the pavement out and hid the tiles; the exposure and the detail of the original look come first */
const darker = (a: string, b: string) => "#" + [1, 3, 5].map((i) => (parseInt(a.slice(i, i + 2), 16) < parseInt(b.slice(i, i + 2), 16) ? a : b).slice(i, i + 2)).join(""); // the lower of the two in every channel
export const warmer = (m: Mood2Def): Mood2Def => ({ ...m, band: { ...m.band, sun: darker(m.band.sun, mixHex(m.band.sun, "#FFC98A", 0.25)), sunI: m.band.sunI * 0.95 } });
export const DAY_BAND = LIGHT.day, OLD_SHADOW = 0.54 /* strength of a figure's shadow in a shot without its own light (Puppet3D) */;
/** a figure in a cast shadow: the shadow colour, 40 % softened towards white, k = how much of the figure stands in it */
export const inShade = (f: Face2, k: number) => mixHex(f.face, mixHex(f.cast, "#FFFFFF", 0.4), k);

export type Look2 = {
  mood?: Mood2Id | Partial<Mood2Def>;  // named mood instead of the light of the shot
  world?: boolean;                     // light model of the sets and vehicles
  ink?: number;                        // depth ink on far edges, 0 = off
  bloom?: number; aces?: number; sat?: number; lift?: number; vignette?: number; // factors on the mood (vignette: strength)
  ssao?: boolean;                      // soft shade in corners and under things: ON with lookV2 (about 8 % more time)
  ssaa?: boolean; softShadows?: boolean; // the slow ones, for thumbnails and single hero stills ONLY, never in a film or a Short (h25-look2-defaults.mjs)
  lamps?: Lamp2[] | number;            // own lamps, or a factor on the lamps of the set
  sun?: "shot" | "mood";               // where shadows fall. "shot" (default) = exactly as in the original look, a named mood changes only colours; "mood" = the sun of the mood (cityDay: 41 deg)
  card?: Card2; cards?: Record<string, Card2 & { inShade?: number }>; // options of the flat figures: all of them / one by id
  acting?: boolean;                    // ActorTrack.act2
  feet?: boolean;                      // walking feet stay on their spot in the world
  noShadows?: "sun" | "figures";        // test only: leaves those shadows out, so a check can measure where they are
};
/** what a video passes: off, on (everyday), "full" (single hero stills), or single parts */
export type LookV2 = boolean | "full" | Look2;
/** `true` = the everyday look of a Short or a 16:9 film: light, ink, bloom, film curve, SSAO. No supersampling, no soft shadows. Figures AND ALL SHADOWS are drawn exactly as before: same shape, same direction, same place, never darker (the user's rule, 24 Dec 2026) */
export const LOOK2: Required<Pick<Look2, "world" | "ink" | "bloom" | "aces" | "sat" | "lift" | "ssao" | "ssaa" | "softShadows" | "acting" | "feet">> & Look2 = { world: true, ink: 0.35, bloom: 1, aces: 1, sat: 1, lift: 1, ssao: true, ssaa: false, softShadows: false, acting: true, feet: false, card: {} };
export type Look2On = typeof LOOK2;
export const lookOf = (v: LookV2 | undefined, shot?: Look2): Look2On | null => { if (v && shot) { const b = lookOf(v)!; return { ...b, ...shot, card: { ...b.card, ...shot.card }, cards: { ...b.cards, ...shot.cards } }; } if (!v) return null; if (v === true) return LOOK2; if (v === "full") return { ...LOOK2, ssaa: true, softShadows: true }; const o = Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined)) as Look2; return { ...LOOK2, ...o, card: { ...LOOK2.card, ...o.card } }; };
export const moodOf = (L: Look2On, band: LightBand | null, interior?: boolean): Mood2Def => { const own = moodOfBand(band ?? DAY_BAND, interior); if (!L.mood) return own; const m = L.mood === "golden" ? warmer(own) : typeof L.mood === "string" ? MOODS2[L.mood] : { ...own, ...L.mood };
  return L.sun === "mood" ? m : { ...m, band: { ...m.band, sunDir: band?.sunDir, shadow: Math.min(band?.shadow ?? OLD_SHADOW, m.band.shadow) } }; }; // the shadows of the shot stay where they were; fog and night may only make them lighter
/** card options of one figure, with the colours of the mood filled in */
export const cardOf = (L: Look2On, id: string, m: Mood2Def): Card2 & { inShade?: number } => ({ shade: m.face.shade, bodyShade: m.face.bodyShade, ...L.card, ...L.cards?.[id] });
