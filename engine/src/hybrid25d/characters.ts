// Hybrid25D character library: the locked named cast, the reusable background crowd, the trait pools behind both, and the
// anti-twin rule. Pure data + pure functions (no drawing). One shared rig draws everyone, front and back.
//   castPresets.sam          -> a CharacterSpec, use in a CastDict or by id ("sam")
//   crowdPresets.c_afro      -> background person, use by id or through the "crowd" item: { who: "c_afro", pose: "stand_watch" }
//   makePerson(seed)         -> a new believable person from the pools; crowdRow(...) / antiTwin(...) place people without twins
import type { CharacterSpec, Archetype } from "./spec";
import type { ArmPreset, Stance } from "./performance";
import type { PropKind } from "./parts/props";

const hash = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const P = (id: string, name: string, s: Omit<CharacterSpec, "id" | "name">): CharacterSpec => ({ id, name, ...s });

// ---------------------------------------------------------------- locked named cast ----------------------------------------------------------------
// Every one reads from the silhouette alone: change a look only on the owner's request.
export const castPresets: Record<string, CharacterSpec> = {
  you: P("you", "You", { archetype: "teen",
    colors: { hair: "#4A3026", hairAccent: "#6B4735", iris: "#3A2A22", primary: "#EFB23C", secondary: "#CE9227", pants: "#33415C", shoes: "#F4F2EC", accent: "#2E8C86",
      tones: { primaryFold: "#CE9227", primaryLight: "#F7C964", string: "#FFF6E0", hairFold: "#38231B", brow: "#38231B", shoeAccent: "#2E8C86", sole: "#FFFFFF", backpack: "#2E8C86", packStyle: "brick" } },
    hair: "messy_swept", outfit: { base: "hoodie" }, shoes: "sneaker", defaultProp: "backpack" }),
  sam: P("sam", "Sam", { archetype: "teen", heightScale: 0.96,
    colors: { hair: "#2B2126", primary: "#F1E9DA", secondary: "#4F8F5B", pants: "#6B5A4A", shoes: "#C8553F", accent: "#4F8F5B", tones: { glasses: "#2B3A4E" } },
    hair: "curly_full", outfit: { base: "tee", overlays: ["cardigan_vest"] }, shoes: "sneaker", faceDetails: { glasses: "round", marks: ["freckles"] }, defaultProp: "none" }),
  henderson: P("henderson", "Mr. Henderson", { archetype: "broad",
    colors: { hair: "#6A5F58", primary: "#9CC3E0", secondary: "#8C3B34", pants: "#5B4E42", shoes: "#4A3226", accent: "#8C3B34", tones: { facialHair: "#5B5049", glasses: "#2B2A2E" } },
    hair: "bald_sides", outfit: { base: "shirt_collared", overlays: ["lab_coat", "tie_lanyard"] }, shoes: "loafer", faceDetails: { glasses: "rect", facialHair: "mustache_curved", marks: ["forehead_lines", "eye_bags"] }, defaultProp: "none" }),
  street_neighbor: P("street_neighbor", "Street neighbor", { archetype: "elder", heightScale: 1.0, widthScale: 1.06, // silver bun + coral trench: nothing like Sam's dark curls
    colors: { hair: "#D9D3DC", hairAccent: "#D9594C", primary: "#D8675A", secondary: "#B34C48", pants: "#4A4468", shoes: "#3C2F4A", accent: "#F2C14E", tones: { shirt: "#FFF3DF", button: "#7A2E33", necklace: "#FFF6E4", glasses: "#5A3F6B", earring: "#F2C14E", brow: "#8F8798" } },
    hair: "top_bun", outfit: { base: "trench", overlays: ["necklace"] }, shoes: "flat", faceDetails: { glasses: "thin_round", lashes: true, earrings: true, marks: ["crow_feet", "laugh_lines", "cheek_blush"] }, defaultProp: "none" }),
  scooter_rider: P("scooter_rider", "Scooter rider", { archetype: "adult", heightScale: 0.98,
    colors: { hair: "#7A3E22", primary: "#2F6F73", secondary: "#F3E6CC", pants: "#C9A26B", shoes: "#5B3A2A", accent: "#E8604C", hat: "#8A5A3A", tones: { hatTrim: "#5E3A24", innerCollar: "#FFF6E4", letter: "B", facialHair: "#6A3520" } },
    hair: "side_sweep", hat: "peaked_cap", outfit: { base: "varsity" }, shoes: "boot", faceDetails: { facialHair: "goatee" }, defaultProp: "none" }),
  devon: P("devon", "Devon", { archetype: "teen", heightScale: 1.05, // smug rival: tall slicked-back wave, varsity jacket, one high brow
    colors: { hair: "#E2B24C", hairAccent: "#FBE3A0", primary: "#8E2A3C", secondary: "#F6EEDC", pants: "#2E3440", shoes: "#F2EEE6", accent: "#F2C14E", tones: { primaryFold: "#6E1E30", letter: "D", brow: "#8A5E1C", shoeAccent: "#8E2A3C", backText: "DEVON" } },
    hair: "slick_back", outfit: { base: "varsity" }, shoes: "sneaker", faceDetails: { browW: 1.25 }, defaultProp: "none" }),
  marcus: P("marcus", "Marcus", { archetype: "teen", heightScale: 1.1, widthScale: 1.06, // athlete: tall flat-top fade, bare shins and NEON red court shoes
    colors: { hair: "#1F1A24", primary: "#F4F4F8", secondary: "#2F4FA8", pants: "#2F4FA8", shoes: "#FF1F3D", accent: "#FFFFFF", tones: { sole: "#FFFFFF", shoeAccent: "#FFD9DF", number: "23", numberCol: "#2F4FA8", primaryFold: "#CFD3E4" } },
    hair: "fade_top", outfit: { base: "sports_tee" }, legs: { shorts: true, side: "#FFFFFF" }, shoes: "sneaker", defaultProp: "none" }),
  judge_head: P("judge_head", "Head judge", { archetype: "elder", heightScale: 1.05, // silver bob, plum blazer, half-moon glasses
    colors: { hair: "#E4DEE6", hairAccent: "#FFFFFF", primary: "#6B3F7E", secondary: "#F2C14E", pants: "#3B3350", shoes: "#2B2A3C", accent: "#F2C14E", tones: { glasses: "#B8862E", shirt: "#FFFDF6", brow: "#8F8798", necklace: "#F2C14E" } },
    hair: "bob", outfit: { base: "blazer" }, shoes: "loafer", faceDetails: { glasses: "half_moon", marks: ["laugh_lines", "forehead_lines", "crow_feet"], lashes: true }, defaultProp: "none" }),
  judge_2: P("judge_2", "Judge 2", { archetype: "broad", // big ginger beard, plaid shirt, no glasses
    colors: { hair: "#B4562A", primary: "#3F7F6B", secondary: "#24584A", pants: "#5A4636", shoes: "#4A3226", accent: "#F2C14E", tones: { facialHair: "#A84C24", brow: "#8E3E1C", plaidThin: "#F6E6B8", lanyard: "#E8604C" } },
    hair: "short_part", outfit: { base: "plaid_shirt", overlays: ["lanyard_badge"] }, shoes: "boot", faceDetails: { facialHair: "beard_full" }, defaultProp: "none" }),
  judge_3: P("judge_3", "Judge 3", { archetype: "adult", heightScale: 1.02, widthScale: 0.95, // high puff, orange cardigan over cream, square glasses
    colors: { hair: "#2A1E26", hairAccent: "#3FA8A0", primary: "#FFF3DF", secondary: "#E07A35", pants: "#2F5D73", shoes: "#7A3E22", accent: "#3FA8A0", tones: { glasses: "#3A2A5A", earring: "#3FA8A0", button: "#7A3E12" } },
    hair: "high_puff", outfit: { base: "sweater", overlays: ["cardigan"] }, shoes: "flat", faceDetails: { glasses: "square_thick", lashes: true, earrings: true }, defaultProp: "none" }),
  nervous_freshman: P("nervous_freshman", "Nervous freshman", { archetype: "kid", heightScale: 1.0,
    colors: { hair: "#A8632E", primary: "#A9D3E8", secondary: "#E86F9A", pants: "#4F6B8F", shoes: "#F0E8DA", accent: "#E86F9A", tones: { glasses: "#2B3A4E", apron: "#E86F9A", apronFold: "#C2527C", shoeAccent: "#4F6B8F" } },
    hair: "spiky", outfit: { base: "crewneck", overlays: ["apron"] }, shoes: "sneaker", faceDetails: { glasses: "oversized", marks: ["freckles"], browW: 0.85 }, defaultProp: "none" }),
};
export const NAMED = Object.keys(castPresets);

// ---------------------------------------------------------------- reusable background crowd ----------------------------------------------------------------
// Hero yellow is reserved: nobody here wears it as a main colour.
export const crowdPresets: Record<string, CharacterSpec> = {
  c_puffs: P("c_puffs", "Puffs + striped tee", { archetype: "kid", colors: { hair: "#33232B", hairAccent: "#E86F9A", primary: "#FFF3E2", secondary: "#E86F9A", pants: "#5877B0", shoes: "#E86F9A", accent: "#E86F9A" }, hair: "puffs", outfit: { base: "striped_tee" }, shoes: "sneaker", faceDetails: { lashes: true }, defaultProp: "none" }),
  c_cap: P("c_cap", "Cap + green tee", { archetype: "kid", heightScale: 1.05, colors: { hair: "#6A4530", primary: "#5FA85A", secondary: "#FFF3DF", pants: "#8A6A48", shoes: "#3B4568", accent: "#D9483A", hat: "#D9483A", tones: { hatTrim: "#FFF3DF" } }, hair: "short_part", hat: "cap_visor", outfit: { base: "tee" }, legs: { shorts: true }, shoes: "sneaker", faceDetails: { marks: ["freckles"] }, defaultProp: "none" }),
  c_beanie: P("c_beanie", "Beanie + plaid", { archetype: "teen", colors: { hair: "#8A4B2A", primary: "#C9473B", secondary: "#3A2A4A", pants: "#3F4F73", shoes: "#D9B98A", accent: "#6E8B4E", tones: { plaidThin: "#FFE2B0" } }, hair: "messy_swept", hat: "beanie_slouch", outfit: { base: "plaid_shirt" }, shoes: "boot", defaultProp: "none" }),
  c_blonde: P("c_blonde", "Long blonde + cardigan", { archetype: "teen", heightScale: 0.98, colors: { hair: "#E8C26A", hairAccent: "#FBE6AE", primary: "#FFFDF6", secondary: "#7FA8D8", pants: "#4A4468", shoes: "#F2EEE6", accent: "#D86A8C" }, hair: "straight_long", outfit: { base: "tee", overlays: ["cardigan"] }, shoes: "flat", faceDetails: { lashes: true }, defaultProp: "none" }),
  c_afro: P("c_afro", "Afro + track suit", { archetype: "teen", heightScale: 1.03, colors: { hair: "#2E2028", primary: "#1F8A8A", secondary: "#FFF3DF", pants: "#1F8A8A", shoes: "#F4F2EC", accent: "#F08A3C" }, hair: "afro", outfit: { base: "track_suit" }, legs: { side: "#FFF3DF" }, shoes: "sneaker", defaultProp: "none" }),
  c_ponytail: P("c_ponytail", "Ponytail + sports tee", { archetype: "teen", colors: { hair: "#B5482A", hairAccent: "#D9703F", primary: "#5C3F9A", secondary: "#FFB84A", pants: "#2B2A3C", shoes: "#FFB84A", accent: "#FFB84A", hat: "#FFFFFF", tones: { hatTrim: "#5C3F9A", number: "9" } }, hair: "ponytail", hat: "sweatband", outfit: { base: "sports_tee" }, legs: { shorts: true }, shoes: "sneaker", faceDetails: { lashes: true, marks: ["freckles"] }, defaultProp: "none" }),
  c_braids: P("c_braids", "Braids + dungarees", { archetype: "kid", heightScale: 0.96, colors: { hair: "#C8622E", hairAccent: "#3FA8A0", primary: "#F7E3C8", secondary: "#4F78B8", pants: "#4F78B8", shoes: "#D9483A", accent: "#3FA8A0", tones: { teeStripe: "#E8604C" } }, hair: "pigtails", outfit: { base: "overalls" }, shoes: "boot", faceDetails: { marks: ["freckles", "cheek_blush"], lashes: true }, defaultProp: "none" }),
  c_buzz: P("c_buzz", "Buzz cut + polo", { archetype: "teen", heightScale: 0.96, widthScale: 1.1, colors: { hair: "#4A3A34", primary: "#26426E", secondary: "#F6EEDC", pants: "#C2A06A", shoes: "#5B3A2A", accent: "#E8604C", tones: { glasses: "#1E1A2C" } }, hair: "buzz", outfit: { base: "polo" }, shoes: "loafer", faceDetails: { glasses: "square_thick" }, defaultProp: "none" }),
  c_scarf: P("c_scarf", "Headscarf + long coat", { archetype: "teen", heightScale: 1.0, colors: { hair: "#33232B", primary: "#E9DCEB", secondary: "#8A5A9E", pants: "#3B3350", shoes: "#F2EEE6", accent: "#3E8E8A", hat: "#3E8E8A" }, hair: "none", hat: "headscarf", outfit: { base: "crewneck", overlays: ["cardigan"] }, shoes: "flat", faceDetails: { lashes: true, glasses: "thin_round" }, defaultProp: "none" }),
  c_locs: P("c_locs", "Locs + zip hoodie", { archetype: "teen", heightScale: 1.06, colors: { hair: "#3A2620", hairAccent: "#D99A3C", primary: "#6A4FB0", secondary: "#4A3585", pants: "#8C93A8", shoes: "#E8604C", accent: "#E8604C", tones: { string: "#FFF3DF" } }, hair: "locs", outfit: { base: "zip_hoodie" }, shoes: "sneaker", defaultProp: "none" }),
  c_spiky: P("c_spiky", "Spiky + crossbody", { archetype: "teen", heightScale: 0.94, colors: { hair: "#1E2238", primary: "#F3F1EA", secondary: "#3E72C0", pants: "#6B5A4A", shoes: "#3E72C0", accent: "#3E72C0" }, hair: "spiky", outfit: { base: "striped_tee", overlays: ["crossbody"] }, shoes: "sneaker", defaultProp: "none" }),
  c_bob: P("c_bob", "Black bob + star sweatshirt", { archetype: "teen", heightScale: 0.92, colors: { hair: "#241C34", hairAccent: "#5A4A86", primary: "#E9A0B4", secondary: "#FFF6DE", pants: "#3F4F73", shoes: "#241C34", accent: "#F2C14E" }, hair: "bob", hairAccessory: "clips", outfit: { base: "crewneck" }, shoes: "boot", faceDetails: { lashes: true }, defaultProp: "none" }),
  c_capback: P("c_capback", "Backward cap + varsity", { archetype: "teen", heightScale: 1.08, widthScale: 1.1, colors: { hair: "#6A4530", primary: "#2F6B4F", secondary: "#F3E6CC", pants: "#4A5068", shoes: "#F4F2EC", accent: "#F08A3C", hat: "#2F6B4F", tones: { hatTrim: "#F3E6CC", letter: "W" } }, hair: "side_sweep", hat: "cap_back", outfit: { base: "varsity" }, shoes: "sneaker", defaultProp: "none" }),
  c_hood: P("c_hood", "Hood up + pack", { archetype: "teen", heightScale: 0.98, colors: { hair: "#5B3A2A", primary: "#8D97AD", secondary: "#6B7590", pants: "#2E3440", shoes: "#E8604C", accent: "#E8604C", hat: "#8D97AD", tones: { hatTrim: "#6B7590", backpack: "#E8604C" } }, hair: "messy_swept", hat: "hood_up", outfit: { base: "hoodie" }, shoes: "sneaker", defaultProp: "backpack" }),
  c_dad: P("c_dad", "Beard + winter wrap", { archetype: "broad", colors: { hair: "#3A2A24", primary: "#5B7FA6", secondary: "#3D5A7A", pants: "#5A4636", shoes: "#5A3A24", accent: "#D9594C", tones: { facialHair: "#3A2A24" } }, hair: "side_sweep", outfit: { base: "chore_jacket", overlays: ["neck_wrap"] }, shoes: "boot", faceDetails: { facialHair: "beard_full" }, defaultProp: "none" }),
  c_mom: P("c_mom", "Wavy auburn + trench", { archetype: "adult", heightScale: 0.98, colors: { hair: "#8E3A2A", hairAccent: "#B85A3C", primary: "#C9A877", secondary: "#9C7B4C", pants: "#3B3350", shoes: "#7A2E33", accent: "#3FA8A0", tones: { earring: "#3FA8A0" } }, hair: "wavy_long", outfit: { base: "trench" }, shoes: "flat", faceDetails: { lashes: true, earrings: true, marks: ["beauty_spot"] }, defaultProp: "none" }),
  c_grandma: P("c_grandma", "Sun hat + cardigan", { archetype: "elder", heightScale: 0.94, widthScale: 1.1, colors: { hair: "#EDE7EC", primary: "#F6D9E0", secondary: "#6FA08A", pants: "#7A6A8C", shoes: "#8A5A3A", accent: "#D9594C", tones: { necklace: "#FFFDF6", glasses: "#8A5A9E" } }, hair: "bob", hat: "sun_hat", outfit: { base: "sweater", overlays: ["cardigan", "necklace"] }, shoes: "loafer", faceDetails: { glasses: "thin_round", marks: ["laugh_lines", "crow_feet", "cheek_blush"], lashes: true }, defaultProp: "none" }),
  c_grandpa: P("c_grandpa", "Bucket hat + grey mustache", { archetype: "elder", heightScale: 1.02, colors: { hair: "#D8D2CC", primary: "#B5653A", secondary: "#FFE9BF", pants: "#6B6A58", shoes: "#4A3226", accent: "#2F6F73", tones: { facialHair: "#A9A29C" } }, hair: "bald_sides", hat: "bucket_hat", outfit: { base: "sweater" }, shoes: "loafer", faceDetails: { facialHair: "mustache_curved", marks: ["forehead_lines", "eye_bags"] }, defaultProp: "none" }),
  c_coach: P("c_coach", "Coach: visor + whistle", { archetype: "broad", heightScale: 0.98, colors: { hair: "#5A4038", primary: "#C23B3B", secondary: "#FFFFFF", pants: "#C23B3B", shoes: "#FFFFFF", accent: "#C23B3B", hat: "#FFFFFF", tones: { hatTrim: "#C23B3B" } }, hair: "buzz", hat: "visor", outfit: { base: "track_suit", overlays: ["whistle"] }, legs: { side: "#FFFFFF" }, shoes: "sneaker", faceDetails: { facialHair: "mustache_curved" }, defaultProp: "none" }),
  c_teacher: P("c_teacher", "Teacher: glasses on head", { archetype: "adult", heightScale: 1.04, colors: { hair: "#5E3A2A", hairAccent: "#8A5A3E", primary: "#3E7F9E", secondary: "#F6EEDC", pants: "#54496E", shoes: "#5A3524", accent: "#F2C14E", tones: { glasses: "#D9483A", lanyard: "#D9483A" } }, hair: "short_part", outfit: { base: "blazer", overlays: ["lanyard_badge"] }, shoes: "loafer", faceDetails: { glasses: "pushed_up", facialHair: "stubble" }, defaultProp: "none" }),
};
export const CROWD = Object.keys(crowdPresets);
export const STUDENTS = CROWD.filter((id) => ["kid", "teen"].includes(crowdPresets[id].archetype));
export const ADULTS = CROWD.filter((id) => !STUDENTS.includes(id));

// ---------------------------------------------------------------- trait pools ----------------------------------------------------------------
export const TRAITS = {
  hair: ["messy_swept", "short_part", "side_sweep", "bob", "ponytail", "curly_full", "bald_sides", "straight_long", "wavy_long", "top_bun", "pigtails", "buzz", "fade_top", "slick_back", "spiky", "puffs", "high_puff", "afro", "locs"] as CharacterSpec["hair"][],
  hat: ["cap_visor", "cap_back", "beanie_slouch", "sun_hat", "peaked_cap", "visor", "sweatband", "hood_up", "headscarf", "bucket_hat"] as NonNullable<CharacterSpec["hat"]>[],
  glasses: ["round", "rect", "thin_round", "square_thick", "oversized", "half_moon", "pushed_up"] as const,
  facialHair: ["mustache_curved", "stubble", "beard_short", "goatee", "beard_full"] as const,
  outfit: ["zip_hoodie", "crewneck", "striped_tee", "plaid_shirt", "varsity", "polo", "blazer", "trench", "track_suit", "sports_tee", "overalls", "sweater", "shirt_collared", "tee", "chore_jacket"] as CharacterSpec["outfit"]["base"][],
  worn: ["cardigan", "crossbody", "lanyard_badge", "necklace", "whistle", "neck_wrap", "apron", "lab_coat"] as NonNullable<CharacterSpec["outfit"]["overlays"]>,
  hairCol: ["#2B2028", "#4A3026", "#7A3E22", "#B5482A", "#E2B24C", "#8E5A3A", "#1E2238"], silver: ["#E4DEE6", "#CFC8CE", "#EDE7EC"],
  main: ["#C9473B", "#2F6B4F", "#3E72C0", "#6A4FB0", "#1F8A8A", "#E07A35", "#E9A0B4", "#5FA85A", "#8E2A3C", "#8D97AD", "#F3F1EA"], second: ["#FFF3DF", "#3A2A4A", "#F08A3C", "#3FA8A0", "#26426E", "#E8604C"],
  pants: ["#3F4F73", "#2E3440", "#6B5A4A", "#C2A06A", "#4A4468", "#5877B0"], shoes: ["#F4F2EC", "#3B4568", "#D9483A", "#5B3A2A", "#1F8A8A"],
};
const pick = <T,>(a: readonly T[], u: number) => a[Math.min(a.length - 1, Math.floor(u * a.length))];
/** a new, repeatable background person from the pools (id p_<seed>) */
export function makePerson(seed: number, arch?: Archetype): CharacterSpec {
  const r = (i: number) => hash(seed * 9.73 + i * 3.17), a: Archetype = arch ?? pick(["kid", "teen", "teen", "teen", "adult", "broad", "elder"] as Archetype[], r(1)), old = a === "elder", grown = old || a === "adult" || a === "broad", lash = r(2) < 0.5, hats = r(3) < 0.3;
  const hair = old ? pick(["bob", "top_bun", "bald_sides", "short_part"] as const, r(4)) : lash ? pick(["bob", "ponytail", "straight_long", "wavy_long", "top_bun", "puffs", "high_puff", "locs", "curly_full"] as const, r(4)) : pick(["messy_swept", "short_part", "side_sweep", "buzz", "fade_top", "slick_back", "spiky", "afro", "locs"] as const, r(4));
  const base = grown ? pick(["plaid_shirt", "polo", "blazer", "trench", "sweater", "chore_jacket", "crewneck"] as const, r(5)) : pick(["zip_hoodie", "crewneck", "striped_tee", "plaid_shirt", "varsity", "polo", "track_suit", "sports_tee", "overalls"] as const, r(5)), pants = pick(TRAITS.pants, r(8)), main = pick(TRAITS.main, r(6)), second = pick(TRAITS.second, r(7));
  return P(`p_${seed}`, "Extra", { archetype: a, heightScale: 0.95 + 0.1 * r(9), widthScale: 0.95 + 0.14 * r(10), colors: { hair: old ? pick(TRAITS.silver, r(11)) : pick(TRAITS.hairCol, r(11)), primary: main, secondary: second, pants: base === "overalls" ? second : base === "track_suit" ? main : pants, shoes: pick(TRAITS.shoes, r(12)), accent: second },
    hair, ...(hats ? { hat: pick(["cap_visor", "cap_back", "beanie_slouch", "bucket_hat", "sweatband"] as const, r(13)) } : {}), outfit: { base, overlays: r(14) < 0.25 ? [pick(["crossbody", "lanyard_badge", "neck_wrap"] as const, r(15))] : [] }, shoes: pick(["sneaker", "sneaker", "boot", "loafer"] as const, r(16)),
    faceDetails: { lashes: lash, glasses: r(17) < 0.28 ? pick(["round", "rect", "thin_round", "square_thick"] as const, r(18)) : "none", facialHair: grown && !lash && r(19) < 0.5 ? pick(TRAITS.facialHair, r(20)) : "none", marks: old ? ["laugh_lines", "crow_feet"] : r(21) < 0.25 ? ["freckles"] : [] }, defaultProp: "none" });
}

// ---------------------------------------------------------------- anti-twin rule ----------------------------------------------------------------
const hue = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), d = M - Math.min(r, g, b); if (d < 0.12) return -1; const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return Math.round(h * 1.5) % 9; };
/** 0 = nothing alike .. 4 = twins: head shape, main colour, archetype, garment */
export const likeness = (a: string, b: string) => { const A = castPresets[a] ?? crowdPresets[a], B = castPresets[b] ?? crowdPresets[b]; if (!A || !B) return a === b ? 4 : 0; if (a === b) return 4;
  return (A.hair + (A.hat ?? "") === B.hair + (B.hat ?? "") ? 2 : 0) + (hue(A.colors.primary) === hue(B.colors.primary) ? 1 : 0) + (A.outfit.base === B.outfit.base ? 1 : 0) + (A.archetype === B.archetype ? 0.4 : 0); };
/** a list of n people from a pool in which the last `gap` neighbours never repeat and adjacent people never look alike */
export function antiTwin(n: number, seed = 1, pool: string[] = CROWD, avoid: string[] = [], gap = 6): string[] {
  const out: string[] = [], free = pool.filter((p) => !avoid.includes(p)), g = Math.min(gap, free.length - 1);
  for (let i = 0; i < n; i++) { const recent = out.slice(-g), prev = out[i - 1]; let best = free[0], bs = 1e9; free.forEach((p, j) => { if (recent.includes(p)) return; const s = (prev ? likeness(prev, p) * 2 : 0) + out.filter((o) => o === p).length * 1.6 + hash(seed * 17.3 + i * 5.1 + j * 2.9); if (s < bs) { bs = s; best = p; } }); out.push(best); }
  return out;
}

// ---------------------------------------------------------------- crowd poses ----------------------------------------------------------------
export type CrowdPose = "stand_idle" | "stand_watch" | "sit_bleacher" | "scatter_react" | "scared" | "walk_pass" | "cheer_hands_up" | "back_view" | "back_cheer" | "judge_react" | "film" | "sit_desk" | "gossip" | "stare_desk" | "carry_walk" | "carry_pant" | "sit_ride" | "lounge" | "sit_watch" | "lounge_watch";
type PoseDef = { mode?: "stand" | "walk" | "run"; stance?: Stance; back?: boolean; frames: number; hop?: number; vars: { arms: ArmPreset; expr: string; prop?: PropKind; look?: [number, number]; view?: "front" | "three_quarter"; tilt?: number }[] };
export const CROWD_POSES: Record<CrowdPose, PoseDef> = {
  stand_idle: { frames: 1, vars: [{ arms: "relaxed", expr: "calm" }, { arms: "phone", expr: "calm", prop: "phone", look: [0.3, 0.7] }, { arms: "hips", expr: "smirk" }, { arms: "hold_front", expr: "calm", prop: "book_notebook" }, { arms: "arms_crossed", expr: "deadpan" }] },
  stand_watch: { frames: 1, vars: [{ arms: "relaxed", expr: "surprised_shy", look: [0.6, 0] }, { arms: "arms_crossed", expr: "skeptical", look: [0.6, 0] }, { arms: "cover_mouth", expr: "shock", look: [0.5, 0.2] }, { arms: "point", expr: "excited", look: [0.6, 0] }, { arms: "hips", expr: "amused", look: [0.6, 0] }] },
  sit_bleacher: { stance: "sit_edge", frames: 1, hop: 0.012, vars: [{ arms: "belly", expr: "surprised_shy", view: "front", look: [0, 0.4] }, { arms: "cheer", expr: "excited", view: "front" }, { arms: "cover_mouth", expr: "shock", view: "front", look: [0.3, 0.3] }, { arms: "relaxed", expr: "calm", look: [0.6, 0.4] }, { arms: "cheer_one", expr: "happy", prop: "pennant", view: "front" }, { arms: "head_grab", expr: "shock" }, { arms: "point", expr: "excited", look: [0.6, 0.3] }, { arms: "hold_front", expr: "amused", prop: "coffee_cup" }] },
  scatter_react: { mode: "run", frames: 8, vars: [{ arms: "relaxed", expr: "shock" }, { arms: "flail", expr: "shock" }, { arms: "cheer", expr: "shock" }] },
  judge_react: { frames: 1, hop: 0.02, vars: [{ arms: "clipboard", expr: "shock", prop: "clipboard", look: [0.6, -0.4] }, { arms: "point", expr: "shock", look: [0.6, -0.4] }, { arms: "head_grab", expr: "shock" }, { arms: "cover_mouth", expr: "shock" }] },
  scared: { frames: 1, hop: 0.03, vars: [{ arms: "head_grab", expr: "shock" }, { arms: "shield", expr: "worried" }, { arms: "cover_mouth", expr: "shock" }, { arms: "flail", expr: "shock" }, { arms: "point", expr: "shock", look: [0.6, 0] }] },
  walk_pass: { mode: "walk", frames: 8, vars: [{ arms: "relaxed", expr: "calm" }, { arms: "phone", expr: "calm", prop: "phone", look: [0.3, 0.7] }, { arms: "hold_front", expr: "smirk", prop: "book_notebook" }] },
  cheer_hands_up: { frames: 1, hop: 0.07, vars: [{ arms: "cheer", expr: "excited" }, { arms: "cheer_one", expr: "happy" }, { arms: "cheer_one", expr: "excited", prop: "pennant" }, { arms: "cheer", expr: "happy", prop: "cheer_sign", view: "front" }] },
  film: { frames: 1, hop: 0.008, vars: [{ arms: "phone_up", expr: "excited", prop: "phone_film", look: [0.4, 0.1] }, { arms: "phone_up", expr: "amused", prop: "phone_film", look: [0.4, 0.2] }, { arms: "phone_up", expr: "happy", prop: "phone_film", look: [0.4, 0] }, { arms: "point", expr: "excited", look: [0.6, 0] }] },
  sit_desk: { stance: "sit_edge", frames: 1, vars: [{ arms: "reach_table", expr: "calm", look: [0.5, 0.5] }, { arms: "write", expr: "calm", prop: "pen", look: [0.4, 0.8] }, { arms: "cover_mouth", expr: "deadpan", look: [0.6, 0] }, { arms: "reach_table", expr: "worried", look: [0.7, -0.1] }, { arms: "write", expr: "deadpan", prop: "pen", look: [0.7, 0] }] },
  /** behind a school desk, facing the lens, eyes on something in the middle (flip = looks the other way) */
  stare_desk: { stance: "sit_edge", frames: 1, vars: [{ arms: "reach_table", expr: "blank", view: "front", look: [0.55, 0] }, { arms: "cover_mouth", expr: "dumbfounded", view: "front", look: [0.5, 0] }, { arms: "arms_crossed", expr: "side_eye", view: "front", look: [0.6, 0] }, { arms: "cheeks", expr: "startled", view: "front", look: [0.4, 0] }, { arms: "reach_table", expr: "suspicious", view: "front", look: [0.6, 0.05] }, { arms: "chin_think", expr: "curious", view: "front", look: [0.5, 0] }, { arms: "cover_mouth", expr: "laughing", view: "front", look: [0.4, 0] }] },
  gossip: { frames: 1, hop: 0.01, vars: [{ arms: "phone", expr: "excited", prop: "phone", look: [0.4, 0.6] }, { arms: "cover_mouth", expr: "surprised_shy", look: [0.8, 0] }, { arms: "point", expr: "amused", look: [0.5, 0.4] }, { arms: "phone", expr: "amused", prop: "phone", look: [0.3, 0.7] }] },
  /** two people under something heavy: flip = the one on the right */
  carry_walk: { mode: "walk", frames: 8, vars: [{ arms: "carry_two", expr: "pained" }, { arms: "carry_two", expr: "determined" }, { arms: "carry_two", expr: "exhausted" }] },
  carry_pant: { frames: 1, hop: 0.012, vars: [{ arms: "carry_two", expr: "exhausted" }, { arms: "carry_two", expr: "pained" }] },
  /** riding on a piece of furniture: upright, or legs along the seat */
  sit_ride: { stance: "sit_edge", frames: 1, hop: 0.01, vars: [{ arms: "relaxed", expr: "content" }, { arms: "arms_crossed", expr: "smug" }, { arms: "wave", expr: "happy" }, { arms: "read_two", expr: "calm", prop: "flyer" }, { arms: "hold_front_one", expr: "content", prop: "coffee_cup" }, { arms: "relaxed", expr: "deadpan", view: "front" }, { arms: "chin_think", expr: "bored" }] },
  /** everybody looks at the time */
  sit_watch: { stance: "sit_edge", frames: 1, hop: 0.01, vars: [{ arms: "watch_look", expr: "puzzled", prop: "wrist_watch", look: [0.3, 0.7] }, { arms: "watch_look", expr: "annoyed", prop: "wrist_watch", look: [0.3, 0.7] }, { arms: "phone", expr: "skeptical", prop: "phone", look: [0.3, 0.6] }, { arms: "watch_look", expr: "worried", prop: "wrist_watch", look: [0.3, 0.7] }] },
  lounge_watch: { stance: "sit_floor", frames: 1, hop: 0.01, vars: [{ arms: "watch_look", expr: "puzzled", prop: "wrist_watch", look: [0.3, 0.7] }, { arms: "watch_look", expr: "worried", prop: "wrist_watch", look: [0.3, 0.7] }, { arms: "watch_look", expr: "annoyed", prop: "wrist_watch", look: [0.3, 0.7] }] },
  lounge: { stance: "sit_floor", frames: 1, hop: 0.01, vars: [{ arms: "relaxed", expr: "content" }, { arms: "read_two", expr: "calm", prop: "flyer" }, { arms: "arms_crossed", expr: "asleep" }, { arms: "wave", expr: "happy" }, { arms: "phone", expr: "amused", prop: "phone", look: [0.3, 0.6] }, { arms: "hold_front_one", expr: "smug", prop: "juice_box" }] },
  back_view: { back: true, frames: 1, vars: [{ arms: "relaxed", expr: "calm" }, { arms: "hips", expr: "calm" }, { arms: "relaxed", expr: "calm", tilt: 0.06 }] },
  back_cheer: { back: true, frames: 1, hop: 0.06, vars: [{ arms: "cheer", expr: "calm" }, { arms: "cheer_one", expr: "calm" }] },
};
export type CrowdEntry = { who: string; pose: CrowdPose; path: { t: number; p: [number, number, number] }[]; flip?: boolean; v?: number; soft?: number; shadow?: number };
/** a line of different people. x0 + i*dx along x at depth z (small jitter), pose shared, arms / faces varied */
export function crowdRow(o: { n: number; x0: number; dx: number; z: number; y?: number; pose: CrowdPose; seed?: number; pool?: string[]; avoid?: string[]; dz?: number; soft?: number; face?: "alternate" | 1 | -1 }): CrowdEntry[] {
  const s = o.seed ?? 1; return antiTwin(o.n, s, o.pool, o.avoid).map((who, i) => ({ who, pose: o.pose, v: Math.floor(hash(s + i * 7.7) * 97) + i, soft: o.soft, flip: o.face === undefined || o.face === "alternate" ? i % 2 === 1 : o.face < 0,
    path: [{ t: 0, p: [o.x0 + i * o.dx + 0.26 * o.dx * (hash(s * 3.1 + i * 5.1) - 0.5), o.y ?? 0, o.z - (o.dz ?? 0.4) * hash(s * 1.7 + i * 2.7)] as [number, number, number] }] }));
}
/** a soft, out-of-focus passer-by sliding across the lens (wipe / parallax). Put it in its own crowd item: { kind: "crowd", list: [foregroundWipe(...)], order: 30, q: 0.4 } */
export function foregroundWipe(cam: { pos: [number, number, number]; look: [number, number, number] }, o: { who: string; t0: number; t1: number; dir?: 1 | -1; dist?: number; span?: number; soft?: number; y?: number; pose?: CrowdPose }): CrowdEntry {
  const fx = cam.look[0] - cam.pos[0], fz = cam.look[2] - cam.pos[2], L = Math.hypot(fx, fz) || 1, ux = fx / L, uz = fz / L, d = o.dist ?? 1.5, w = (o.span ?? 1.9) * (o.dir ?? 1), at = (k: number): [number, number, number] => [cam.pos[0] + ux * d - uz * w * k, o.y ?? 0, cam.pos[2] + uz * d + ux * w * k];
  return { who: o.who, pose: o.pose ?? "walk_pass", soft: o.soft ?? 9, shadow: 0, path: [{ t: o.t0, p: at(-1) }, { t: o.t1, p: at(1) }] };
}
/** seat height above the soles for the sit_edge stance (metres): put a seated person at y = seatTop - seatDrop(id) */
export const ARCH_SCALE: Record<Archetype, number> = { kid: 0.74, teen: 0.9, adult: 1, broad: 1.06, elder: 0.96, toddler: 0.52, lanky: 1.1, wide: 0.98, muscular: 1.12, stocky: 0.82, pear: 0.95, hunched: 0.84, petite: 0.88 };
export const seatDrop = (id: string) => { const s = castPresets[id] ?? crowdPresets[id]; return 0.27 * 1.64 * (s ? ARCH_SCALE[s.archetype] * (s.heightScale ?? 1) : 1); };
/** whole-head emotion washes for ActorTrack.headTint */
export const EMO = { embarrassed: "#F58FA0", rage: "#F0503C", sick: "#A8C46A", cold: "#8DB6EC" };
