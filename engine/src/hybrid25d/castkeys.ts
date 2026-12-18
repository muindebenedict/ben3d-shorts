// Hybrid25D v2 cast tokens: flat colour keys (the hero owns one saturated hue, supporting cast get their own, extras are
// muted), age-variant rig slots on top of the archetypes, and a state-mapped glow / indicator ramp for HUD props.
// Reference grammar (v2 audit): the lead is keyed by one strong costume colour that recurs in every shot; crowds are
// small, desaturated and simple so the eye goes to the hero.
import type { CharacterSpec, Archetype, Mark } from "./spec";
import { mixHex, shade, tint } from "./draw";

export type KeyRole = "hero" | "support" | "extra";
export type ColorKey = { primary: string; secondary: string; accent: string; fold?: string };
// hero keys: one saturated, high-value costume hue each (distinct hue sectors, never two heroes in the same sector)
export const HERO_KEYS: Record<string, ColorKey> = {
  cobalt: { primary: "#2E66D9", secondary: "#244FAE", accent: "#6FD3E6" }, teal: { primary: "#2E9389", secondary: "#22746C", accent: "#38B2AC" },
  tangerine: { primary: "#E9822F", secondary: "#C76A1F", accent: "#FFD36A" }, plum: { primary: "#8A4FC8", secondary: "#6E3BA6", accent: "#F2A6E0" },
  grass: { primary: "#4FA34A", secondary: "#3C8239", accent: "#E6F27A" }, coral: { primary: "#E2585E", secondary: "#BF4249", accent: "#FFC1A6" },
  mustard: { primary: "#E0A93A", secondary: "#BF8A26", accent: "#7A4FD0" }, forest: { primary: "#3E6B4A", secondary: "#2E523A", accent: "#E8C46A" },
};
/** apply a colour key; extras are pulled toward grey + value (they recede) */
export const keyed = (spec: CharacterSpec, key: ColorKey, role: KeyRole = "hero"): CharacterSpec => {
  const mute = role === "extra" ? 0.45 : role === "support" ? 0.12 : 0, m = (c: string) => (mute ? mixHex(c, "#9AA0A8", mute) : c);
  return { ...spec, colors: { ...spec.colors, primary: m(key.primary), secondary: m(key.secondary), accent: m(key.accent),
    tones: { ...spec.colors.tones, primaryFold: key.fold ?? shade(m(key.primary), 0.8), primaryLight: tint(m(key.primary), 0.2) } } };
};

// age variants: the same character across a life (child / teen / adult / elder) keeps its key colours + hair colour;
// archetype, height and age marks change. Height scales are relative to each archetype's own scale.
export type Age = "child" | "teen" | "adult" | "elder";
const AGE: Record<Age, { archetype: Archetype; heightScale: number; marks: Mark[]; hairGrey: number }> = {
  child: { archetype: "kid", heightScale: 0.95, marks: ["freckles"], hairGrey: 0 }, teen: { archetype: "teen", heightScale: 1, marks: [], hairGrey: 0 },
  adult: { archetype: "adult", heightScale: 1, marks: [], hairGrey: 0.05 }, elder: { archetype: "elder", heightScale: 0.98, marks: ["forehead_lines", "crow_feet"], hairGrey: 0.7 },
};
export const ageVariant = (spec: CharacterSpec, age: Age, opts: { broad?: boolean } = {}): CharacterSpec => {
  const a = AGE[age], keepMarks = (spec.faceDetails?.marks ?? []).filter((x) => x === "cheek_blush");
  return { ...spec, id: `${spec.id}_${age}`, archetype: age === "adult" && opts.broad ? "broad" : a.archetype, heightScale: a.heightScale * (spec.heightScale ?? 1),
    colors: { ...spec.colors, hair: a.hairGrey ? mixHex(spec.colors.hair, "#C9CDD2", a.hairGrey) : spec.colors.hair, hairAccent: a.hairGrey ? "#E4E6E9" : spec.colors.hairAccent },
    faceDetails: { ...spec.faceDetails, marks: [...new Set([...keepMarks, ...a.marks])] } };
};

// state-mapped glow / indicator ramp: idle -> charging -> ready -> peak -> overload. value 0..1 (or a named state) gives
// the indicator colour, glow strength and a pulse rate (Hz) so a HUD pill, a sole light or an eye glow all read the same.
export type GlowState = "idle" | "charging" | "ready" | "peak" | "overload";
export const GLOW_RAMP: { at: number; state: GlowState; color: string; glow: number; pulse: number }[] = [
  { at: 0, state: "idle", color: "#5C6B8A", glow: 0, pulse: 0 }, { at: 0.35, state: "charging", color: "#38B2AC", glow: 0.35, pulse: 0.8 },
  { at: 0.7, state: "ready", color: "#6FE3D8", glow: 0.7, pulse: 1.4 }, { at: 0.9, state: "peak", color: "#FFE16A", glow: 1, pulse: 2.2 },
  { at: 1.0, state: "overload", color: "#FF5A5F", glow: 1, pulse: 6 },
];
export const glowAt = (v: number | GlowState, t = 0) => {
  const x = typeof v === "number" ? Math.max(0, Math.min(1, v)) : GLOW_RAMP.find((r) => r.state === v)!.at;
  let i = 0; for (let j = 0; j < GLOW_RAMP.length; j++) if (x >= GLOW_RAMP[j].at) i = j;
  const a = GLOW_RAMP[i], b = GLOW_RAMP[Math.min(GLOW_RAMP.length - 1, i + 1)], u = b.at > a.at ? (x - a.at) / (b.at - a.at) : 0;
  const pulse = a.pulse + (b.pulse - a.pulse) * u, glow = (a.glow + (b.glow - a.glow) * u) * (pulse ? 0.85 + 0.15 * Math.sin(2 * Math.PI * pulse * t) : 1);
  return { state: a.state, color: mixHex(a.color, b.color, u), glow, pulse };
};
