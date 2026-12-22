// Hybrid25D role presets + deterministic background extras + cast reference resolution for manifests.
// A manifest names actors by id; ids resolve through (1) the beat/stage `cast` dictionary, (2) the family + role presets,
// (3) "extra_<seed>". A CastRef is a preset name, { role, override }, { extra: true, seed }, or a full CharacterSpec.
import { castPresets, crowdPresets } from "./characters";
import type { CharacterSpec, Archetype, Mark } from "./spec";
import { FAMILY } from "./spec";
import { buildCast } from "./build";
import type { CastDef } from "./rig2d";
import { hash } from "./motion";
import { mute, shade } from "./draw";
import type { HairStyle } from "./parts/hair";
import type { OutfitBase, OutfitOverlay } from "./parts/outfits";
import type { GlassesKind, FacialHair } from "./parts/face";
import { ROLES3, extra3 } from "./roles3";

const role = (id: string, name: string, s: Omit<CharacterSpec, "id" | "name">): CharacterSpec => ({ id, name, ...s });
export const ROLES: Record<string, CharacterSpec> = {
  chef: role("chef", "Chef", { archetype: "broad", colors: { hair: "#3B3330", primary: "#FAF8F2", secondary: "#B9503F", pants: "#3A3F47", shoes: "#2E2A28", accent: "#B9503F", tones: { apron: "#B9503F" } },
    hair: "short_part", hat: "chef_toque", outfit: { base: "tee", overlays: ["chef_coat", "apron"] }, shoes: "loafer", faceDetails: { facialHair: "beard_short" }, defaultProp: "pan_spatula" }),
  teacher: role("teacher", "Teacher", { archetype: "adult", colors: { hair: "#5A4232", primary: "#E9E2D3", secondary: "#6F8B6A", pants: "#4A4F5C", shoes: "#5A3A2A", accent: "#C46A4A" },
    hair: "bob", hairAccessory: "clips", outfit: { base: "shirt_collared", overlays: ["cardigan_vest"] }, shoes: "loafer", faceDetails: { glasses: "round", lashes: true }, defaultProp: "pointer" }),
  student: role("student", "Student", { archetype: "kid", colors: { hair: "#2C2E33", primary: "#E7B54A", secondary: "#3F6FA8", pants: "#3F4A5C", shoes: "#C24A3E", accent: "#3F6FA8", tones: { backpack: "#3F6FA8" } },
    hair: "side_sweep", outfit: { base: "sweater" }, shoes: "sneaker", faceDetails: { marks: ["freckles"] }, defaultProp: "backpack" }),
  friend_a: role("friend_a", "Friend A", { archetype: "teen", colors: { hair: "#3A2A22", primary: "#D9683F", secondary: "#F4EBDD", pants: "#2F3B52", shoes: "#F2F0EA", accent: "#2F6B8F", hat: "#2F6B8F" },
    hair: "curly_round", hat: "cap_visor", outfit: { base: "tee" }, shoes: "sneaker", defaultProp: "none" }),
  friend_b: role("friend_b", "Friend B", { archetype: "teen", colors: { hair: "#8A5B3A", primary: "#7E6BB0", secondary: "#EFE6F6", pants: "#36384A", shoes: "#E9E4F0", accent: "#E3A13C" },
    hair: "ponytail", hairAccessory: "headband", outfit: { base: "sweater" }, shoes: "sneaker", faceDetails: { lashes: true }, defaultProp: "book_notebook" }),
  doctor: role("doctor", "Doctor", { archetype: "adult", colors: { hair: "#2F2A28", primary: "#8FB5D6", secondary: "#3F6FA8", pants: "#3D4A5E", shoes: "#2E2A28", accent: "#C24A3E" },
    hair: "side_sweep", outfit: { base: "shirt_collared", overlays: ["lab_coat", "tie_lanyard"] }, shoes: "loafer", faceDetails: { glasses: "rect" }, defaultProp: "clipboard" }),
  driver: role("driver", "Driver", { archetype: "broad", colors: { hair: "#4A3F38", primary: "#DCE3EA", secondary: "#2E4A6E", pants: "#2E3440", shoes: "#2A2624", accent: "#2E4A6E", hat: "#2E4A6E" },
    hair: "bald_sides", hat: "cap_visor", outfit: { base: "shirt_collared", overlays: ["tie_lanyard"] }, shoes: "boot", faceDetails: { facialHair: "stubble" }, defaultProp: "none" }),
  shopkeeper: role("shopkeeper", "Shopkeeper", { archetype: "adult", colors: { hair: "#2C2522", primary: "#C9A86A", secondary: "#4F7A5A", pants: "#4A4038", shoes: "#4A3326", accent: "#D96B52" },
    hair: "curly_round", outfit: { base: "shirt_collared", overlays: ["apron"] }, shoes: "flat", faceDetails: { earrings: true, marks: ["cheek_blush"] }, defaultProp: "clipboard" }),
  barista: role("barista", "Barista", { archetype: "teen", colors: { hair: "#6B4A35", primary: "#3E4A52", secondary: "#B5835A", pants: "#2C2F36", shoes: "#2C2F36", accent: "#B5835A", hat: "#8E5A3E" },
    hair: "bob", hat: "beanie", outfit: { base: "tee", overlays: ["apron"] }, shoes: "sneaker", faceDetails: { marks: ["freckles"] }, defaultProp: "coffee_cup" }),
  elder: role("elder", "Grandpa", { archetype: "elder", colors: { hair: "#D9D6D0", primary: "#E8E0CF", secondary: "#8A6A4A", pants: "#5A5248", shoes: "#4A3A2E", accent: "#7A5A3E" },
    hair: "bald_sides", outfit: { base: "shirt_collared", overlays: ["cardigan_vest"] }, shoes: "loafer", faceDetails: { glasses: "round", facialHair: "mustache_curved", marks: ["forehead_lines", "crow_feet"] }, defaultProp: "book_notebook" }),
};
export const ROLE_IDS = Object.keys(ROLES);

// ---------- deterministic background extras: muted, desaturated, quieter than the hero family ----------
export type ExtraOpts = { archetype?: Archetype; outfit?: OutfitBase; mute?: number; id?: string };
const pick = <T,>(arr: readonly T[], u: number) => arr[Math.min(arr.length - 1, Math.floor(u * arr.length))];
const SHIRTS = ["#7E9AB5", "#B88B6E", "#8DA88A", "#C2A35E", "#9C7FA8", "#C98E7E", "#6F9A9A", "#A6A08C", "#8C9BC4", "#B9A27E"];
const SECONDS = ["#E8E2D6", "#5D6B7A", "#A0785A", "#6E8A6A", "#C9B48E", "#7A6A8A"];
const PANTS = ["#4A4F5C", "#5C5246", "#3F4A52", "#6A5E54", "#45505A", "#555060"];
const HAIRS = ["#3B3330", "#5A4232", "#2C2E33", "#7A6A55", "#4A3A2E", "#8A6A4A", "#2A2522"];
const SHOES = ["#3A3430", "#5A4636", "#2E3440", "#6A5A4A", "#E6E2DA"];
export function makeExtra(seed: number, opts: ExtraOpts = {}): CharacterSpec {
  const r = (i: number) => hash(seed * 13.37 + i * 7.11), m = opts.mute ?? 0.38;
  const u0 = r(1), arch: Archetype = opts.archetype ?? (u0 < 0.25 ? "teen" : u0 < 0.68 ? "adult" : u0 < 0.88 ? "broad" : "elder");
  const hairs: HairStyle[] = arch === "elder" ? ["bald_sides", "short_part", "bob"] : arch === "broad" ? ["short_part", "bald_sides", "side_sweep", "curly_round"] : ["messy_swept", "bob", "ponytail", "curly_round", "side_sweep", "short_part", "bun_ribbon"];
  const bases: OutfitBase[] = arch === "broad" ? ["chore_jacket", "shirt_collared", "sweater", "tee"] : arch === "elder" ? ["shirt_collared", "sweater", "quilted_coat"] : ["tee", "sweater", "hoodie", "shirt_collared", "simple_dress", "quilted_coat"];
  const base = opts.outfit ?? pick(bases, r(3));
  const over: OutfitOverlay[] = r(4) < 0.22 ? [base === "shirt_collared" || base === "tee" ? "cardigan_vest" : "scarf"] : [];
  const glasses: GlassesKind = r(5) < 0.22 ? (r(6) < 0.5 ? "round" : "rect") : "none";
  const fh: FacialHair = (arch === "broad" || arch === "elder") && r(7) < 0.4 ? pick(["mustache_curved", "stubble", "beard_short"] as FacialHair[], r(8)) : "none";
  const hair = pick(hairs, r(2)), hairCol = arch === "elder" ? pick(["#CFCBC4", "#A8A29A", "#E0DDD6"], r(9)) : pick(HAIRS, r(9));
  const primary = mute(pick(SHIRTS, r(10)), m), secondary = mute(pick(SECONDS, r(11)), m * 0.8);
  const marks: Mark[] = arch === "elder" ? ["crow_feet"] : r(12) < 0.18 ? ["freckles"] : [];
  return { id: opts.id ?? `extra_${seed}`, name: "Extra", archetype: arch, heightScale: 0.96 + r(13) * 0.08, widthScale: 0.94 + r(14) * 0.14,
    colors: { hair: hairCol, primary, secondary, pants: mute(pick(PANTS, r(15)), m * 0.6), shoes: pick(SHOES, r(16)), accent: shade(secondary, 0.85) },
    hair, hairAccessory: hair === "bun_ribbon" || hair === "ponytail" ? "ribbon" : "none", outfit: { base, overlays: over },
    shoes: base === "simple_dress" ? "flat" : pick(["sneaker", "loafer", "flat", "boot"] as const, r(17)),
    faceDetails: { glasses, facialHair: fh, marks, lashes: hair === "bun_ribbon" || hair === "ponytail" || base === "simple_dress" }, defaultProp: "none" };
}

// ---------- references + overrides ----------
type FaceShort = NonNullable<CharacterSpec["faceDetails"]>;
export type SpecOverride = Partial<Omit<CharacterSpec, "colors" | "outfit" | "faceDetails">> & FaceShort & {
  colors?: Partial<CharacterSpec["colors"]>; outfit?: Partial<CharacterSpec["outfit"]>; faceDetails?: FaceShort };
export type CastRef = string | CharacterSpec | { role: string; override?: SpecOverride; id?: string } | { extra: true; seed: number; opts?: ExtraOpts; override?: SpecOverride };
export type CastDict = Record<string, CastRef>;

const FACE_KEYS = ["lashes", "glasses", "facialHair", "marks", "earrings"] as const;
export function applyOverride(spec: CharacterSpec, o?: SpecOverride): CharacterSpec {
  if (!o) return spec;
  const { colors, outfit, faceDetails, ...rest } = o; const fd: FaceShort = { ...spec.faceDetails, ...faceDetails };
  const top: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rest)) { if ((FACE_KEYS as readonly string[]).includes(k)) (fd as Record<string, unknown>)[k] = v; else top[k] = v; }
  return { ...spec, ...(top as Partial<CharacterSpec>), colors: { ...spec.colors, ...colors, tones: { ...spec.colors.tones, ...colors?.tones } }, outfit: { ...spec.outfit, ...outfit }, faceDetails: fd };
}
export function specOf(ref: CastRef, id?: string): CharacterSpec {
  if (typeof ref === "string") { const s = FAMILY[ref] ?? ROLES[ref] ?? castPresets[ref] ?? crowdPresets[ref] ?? ROLES3[ref]; if (s) return id && id !== s.id ? { ...s, id } : s;
    const m = /^extra_(\d+)$/.exec(ref); if (m) return makeExtra(+m[1], { id }); const m3 = /^extra3(m?)_(\d+)$/.exec(ref); if (m3) return extra3(+m3[2], { id, tone: m3[1] ? "muted" : "bright" }); throw new Error(`Hybrid25D: unknown cast "${ref}"`); }
  if ("extra" in ref) return applyOverride(makeExtra(ref.seed, { ...ref.opts, id: ref.opts?.id ?? id }), ref.override);
  if ("role" in ref && !("archetype" in ref)) return applyOverride({ ...specOf(ref.role), id: ref.id ?? id ?? ref.role }, ref.override);
  return ref as CharacterSpec;
}
// actor id -> compiled CastDef (dictionary first, then presets, then extra_<seed>)
export function castOf(id: string, dict?: CastDict): CastDef { return buildCast(specOf(dict?.[id] ?? id, id)); }
export const isExtraId = (id: string, dict?: CastDict) => { const r = dict?.[id]; return /^extra(3m?)?_/.test(id) || (typeof r === "object" && "extra" in r); };
