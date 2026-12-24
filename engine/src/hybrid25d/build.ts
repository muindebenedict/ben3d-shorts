// Hybrid25D cast compiler: CharacterSpec (JSON) -> CastDef (draw closures for rig2d.drawCharacter). Memoized per spec JSON,
// so a spec used by many shots/actors compiles once. Canvas rows grow only when a hat / fx needs headroom.
import { INK, SKIN } from "./palette";
import { BASE_PROP, Proportions, FOOT_Y, CANVAS_H, FIG_PX } from "./metrics";
import type { CastDef, BodyCtx, HeadCtx } from "./rig2d";
import type { FaceSpec } from "./face2d";
import { shade, tint } from "./draw";
import type { CharacterSpec, Archetype } from "./spec";
import { STYLE } from "./style";
import { HAIR, drawHairAccessories, HairAccessory } from "./parts/hair";
import { HATS, HAT_COL } from "./parts/hats";
import { BASES, OVERLAYS, shoeFor, Pal, Fit } from "./parts/outfits";
import { faceOverlay, drawEarrings, GlassesKind, FacialHair } from "./parts/face";
import { drawBackpack } from "./parts/props";
import { drawBrickWorn } from "./parts/school";
import { HAIR2, HATS2, HAT_COL2, Hat2, drawHairBackView } from "./parts/hair2";
import { BASES2, OVERLAYS2, drawTorsoBackView } from "./parts/outfits2";
import { drawGlasses2, drawFacialHair2, drawMarks2, drawPushedUp } from "./parts/face2";
import type { HairPart } from "./parts/hair";
import type { Base, Overlay } from "./parts/outfits";
import type { FaceGeo, FaceState } from "./face2d";
import { ARCHETYPES3, HAIR3, HATS3, HAT_COL3, BACK_AS3, MARKS3, isBeard3, isGlasses3, drawGlasses3, drawFacialHair3, drawMarks3 } from "./parts/cast3";
import { BASES3, OVERLAYS3, isShoe3, shoe3, ShoeKind3 } from "./parts/outfits3";
import type { ShoeKind } from "./parts/outfits";

// old parts + the cast library (hair2 / outfits2 / face2) in one lookup
const HAIRS: Record<string, HairPart> = { ...HAIR3, ...HAIR, ...HAIR2 }, HATS_ALL: Record<string, Hat2 | null> = { ...HATS3, ...HATS, ...HATS2 }, HAT_COLS: Record<string, [string, string]> = { ...HAT_COL3, ...HAT_COL, ...HAT_COL2 };
const BASES_ALL: Record<string, Base> = { ...BASES3, ...BASES, ...BASES2 }, OVERLAYS_ALL: Record<string, Overlay> = { ...OVERLAYS3, ...OVERLAYS, ...OVERLAYS2 };
const GLASSES1 = ["none", "round", "rect"], FHAIR1 = ["none", "mustache_curved", "stubble", "beard_short"];

type Arch = { scale: number; P: Proportions; face: Pick<FaceSpec, "eyeY" | "mouthY" | "eyeSep" | "eyeR" | "browW" | "lowerLid">; shape: { n: number; chin: number }; fit: Fit; stoop?: number };
const P = (o: Partial<Proportions>): Proportions => ({ ...BASE_PROP, ...o });
export const ARCHETYPES: Record<Archetype, Arch> = { ...ARCHETYPES3,
  kid: { scale: 0.74, P: P({ headTop: 1.0, chin: 0.6, headW: 0.44, shoulderY: 0.57, shoulderW: 0.125, hipY: 0.35, hipW: 0.056, thigh: 0.156, shin: 0.154, upperArm: 0.12, foreArm: 0.112, hand: 0.062, limbW: 0.082, armW: 0.076, shoeL: 0.16, shoeH: 0.074 }),
    face: { eyeY: 0.12, mouthY: 0.48, eyeSep: 0.38, eyeR: 0.21, browW: 0.08 }, shape: { n: 2.6, chin: 0.22 }, fit: { top: 1.1, bot: 0.12 } },
  teen: { scale: 0.9, P: P({ headTop: 1.0, chin: 0.62, headW: 0.4, shoulderY: 0.585, shoulderW: 0.13, hipY: 0.36, hipW: 0.058, thigh: 0.161, shin: 0.161, upperArm: 0.125, foreArm: 0.118, hand: 0.058, limbW: 0.08, armW: 0.074, shoeL: 0.155, shoeH: 0.072 }),
    face: { eyeY: 0.1, mouthY: 0.5, eyeSep: 0.38, eyeR: 0.2, browW: 0.085 }, shape: { n: 2.6, chin: 0.2 }, fit: { top: 1.1, bot: 0.13 } },
  adult: { scale: 1.0, P: P({ headTop: 1.0, chin: 0.65, headW: 0.34, shoulderY: 0.61, shoulderW: 0.12, hipY: 0.37, hipW: 0.052, thigh: 0.176, shin: 0.174, upperArm: 0.13, foreArm: 0.122, hand: 0.05, limbW: 0.062, armW: 0.064, shoeL: 0.1, shoeH: 0.04 }),
    face: { eyeY: 0.14, mouthY: 0.55, eyeSep: 0.37, eyeR: 0.185, browW: 0.065 }, shape: { n: 2.3, chin: 0.18 }, fit: { top: 1.05, bot: 0.15 } },
  broad: { scale: 1.06, P: P({ headTop: 1.0, chin: 0.67, headW: 0.31, shoulderY: 0.635, shoulderW: 0.14, hipY: 0.38, hipW: 0.058, thigh: 0.177, shin: 0.175, upperArm: 0.14, foreArm: 0.128, hand: 0.05, limbW: 0.075, armW: 0.072, shoeL: 0.115, shoeH: 0.052 }),
    face: { eyeY: 0.06, mouthY: 0.62, eyeSep: 0.38, eyeR: 0.165, browW: 0.095, lowerLid: true }, shape: { n: 2.7, chin: 0.12 }, fit: { top: 1.08, bot: 0.14 } },
  elder: { scale: 0.96, P: P({ headTop: 1.0, chin: 0.655, headW: 0.33, shoulderY: 0.6, shoulderW: 0.118, hipY: 0.36, hipW: 0.054, thigh: 0.17, shin: 0.17, upperArm: 0.128, foreArm: 0.12, hand: 0.05, limbW: 0.064, armW: 0.064, shoeL: 0.11, shoeH: 0.046 }),
    face: { eyeY: 0.08, mouthY: 0.6, eyeSep: 0.37, eyeR: 0.16, browW: 0.085, lowerLid: true }, shape: { n: 2.5, chin: 0.14 }, fit: { top: 1.04, bot: 0.145 }, stoop: 0.05 },
};

// v2 proportions: smaller head share, shoulders raised by ~85 % of the chin lift (no giraffe neck), arms lengthened with
// them so relaxed hands still hang at the hip. Head-relative parts (face, hair, hats) follow automatically.
const styleP = (P: Proportions): Proportions => {
  const f = STYLE.headShare; if (f === 1 && STYLE.headWidth === 1) return P;
  const head = P.headTop - P.chin, chin = P.headTop - head * f, d = (chin - P.chin) * 0.85;
  return { ...P, chin, headW: P.headW * STYLE.headWidth, shoulderY: P.shoulderY + d, upperArm: P.upperArm + d * 0.55, foreArm: P.foreArm + d * 0.4 };
};
const CACHE = new Map<string, CastDef>();
export function buildCast(spec: CharacterSpec): CastDef {
  const key = STYLE.name + JSON.stringify(spec); const hit = CACHE.get(key); if (hit) return hit;
  const A = ARCHETYPES[spec.archetype], C = spec.colors, tn = C.tones ?? {}, ws = spec.widthScale ?? 1, scale = A.scale * (spec.heightScale ?? 1);
  const skin = C.face ?? SKIN;
  const pal: Pal = { skin, primary: C.primary, primaryFold: tn.primaryFold ?? shade(C.primary, 0.8), primaryLight: tn.primaryLight ?? tint(C.primary, 0.22),
    secondary: C.secondary, secondaryFold: tn.secondaryFold ?? shade(C.secondary, 0.82), accent: C.accent, pants: C.pants, pantsFold: tn.pantsFold ?? shade(C.pants, 0.8), shoes: C.shoes, tones: tn };
  const hairCols = { hair: C.hair, fold: tn.hairFold ?? shade(C.hair, 0.78), accent: C.hairAccent };
  const hair = HAIRS[spec.hair], hat = spec.hat && spec.hat !== "none" ? HATS_ALL[spec.hat] : null, [hatC, hatT] = spec.hat ? HAT_COLS[spec.hat] : ["", ""];
  const hatCol = C.hat ?? hatC, hatTrim = tn.hatTrim ?? hatT;
  const acc: HairAccessory[] = ([] as HairAccessory[]).concat(spec.hairAccessory ?? []).filter((x) => x !== "none");
  const base = BASES_ALL[spec.outfit.base], ovs = (spec.outfit.overlays ?? []).map((o) => OVERLAYS_ALL[o]);
  const fit: Fit = { top: A.fit.top, bot: A.fit.bot * ws };
  const hem = Math.min(base.hem, ...ovs.map((o) => o.hem ?? 0));
  const sleeve = [...ovs].reverse().find((o) => o.sleeve)?.sleeve?.(pal) ?? base.sleeve(pal);
  const fd = spec.faceDetails ?? {}, marks: string[] = fd.marks ?? [];
  const wearPack = spec.defaultProp === "backpack";
  const face: FaceSpec = { ...A.face, iris: C.iris ?? "#2A2A35", irisGlow: C.irisGlow, lashes: fd.lashes, skin,
    browColor: tn.brow ?? shade(C.hair, 0.72), cheeks: marks.includes("cheek_blush") ? tn.cheeks ?? "#F0A7A0" : undefined,
    foreheadLines: marks.includes("forehead_lines"), crowFeet: marks.includes("crow_feet"), freckles: marks.includes("freckles") ? tn.freckles ?? "#C98B6B" : undefined,
    overlay: faceOverlay((GLASSES1.includes(fd.glasses ?? "none") ? fd.glasses ?? "none" : "none") as GlassesKind, tn.glasses ?? "#1E242D", (FHAIR1.includes(fd.facialHair ?? "none") ? fd.facialHair ?? "none" : "none") as FacialHair, tn.facialHair ?? shade(C.hair, 0.85)) };
  if (fd.browW) face.browW *= fd.browW; if (fd.eyeR) face.eyeR *= fd.eyeR;
  const m2 = marks.filter((m) => ["laugh_lines", "eye_bags", "cheek_lines", "beauty_spot"].includes(m)), g2 = !GLASSES1.includes(fd.glasses ?? "none"), f2 = !FHAIR1.includes(fd.facialHair ?? "none"), first = face.overlay, m3 = marks.filter((m) => MARKS3.includes(m));
  if (m2.length || g2 || f2 || m3.length) face.overlay = (c: CanvasRenderingContext2D, g: FaceGeo, f: FaceState) => { drawMarks2(c, g, m2); if (m3.length) drawMarks3(c, g, m3, tn.brow ?? shade(C.hair, 0.72)); const fhc = tn.facialHair ?? shade(C.hair, 0.85), gc = tn.glasses ?? "#1E242D"; if (f2) (isBeard3(fd.facialHair) ? drawFacialHair3 : drawFacialHair2)(c, g, fd.facialHair!, fhc); first?.(c, g, f); if (g2) (isGlasses3(fd.glasses) ? drawGlasses3 : drawGlasses2)(c, g, fd.glasses!, gc); };
  // hair above a hat's cut line is tucked under it (no curls poking through the crown)
  const tucked = (h: HeadCtx, draw: () => void) => { const cut = hat?.cut; if (cut === undefined) return draw(); if (cut > 2) return; h.c.save(); h.c.beginPath(); h.c.rect(-4 * h.a, cut * h.b, 8 * h.a, 8 * h.b); h.c.clip(); draw(); h.c.restore(); };
  // canvas headroom: hair / hat top and the shock-line ring must fit above the head
  const Pp = styleP(A.P), hb = (Pp.headTop - Pp.chin) / 2, ha = Pp.headW / 2, hcY = (Pp.headTop + Pp.chin) / 2;
  const top = hcY + hb * Math.max(hair.top, hat?.top ?? 0), fxTop = hcY + 1.5 * Math.max(ha, hb) + 0.26 * ha;
  const needPx = Math.max(top, fxTop) * FIG_PX * scale + 14, extra = needPx > FOOT_Y ? Math.ceil((needPx - FOOT_Y) / 64) * 64 : 0;
  const def: CastDef = {
    id: spec.id, name: spec.name ?? spec.id, scale, P: Pp, face, hemY: Pp.hipY + hem, shape: A.shape, skin, ws, stoop: A.stoop, glove: tn.glove,
    sleeve, pants: { fill: C.pants, fold: pal.pantsFold, cuff: tn.pantsCuff, ...(spec.legs?.shorts ? { shorts: tn.sock ?? "#FFFFFF" } : {}), ...(spec.legs?.side ? { side: spec.legs.side } : {}), ...(tn.kneeHole ? { hole: tn.kneeHole } : {}), ...(base.legMotif ? { motif: base.legMotif } : {}), ...(Pp.limbW / Pp.shoeH > 1.75 ? { trim: true } : {}) },
    canvasH: CANVAS_H + extra, footY: FOOT_Y + extra, top, ...(spec.cardW ? { canvasW: spec.cardW } : {}),
    drawBack: (b: BodyCtx) => { for (const o of ovs) o.back?.(b, pal); base.back?.(b, pal); if (wearPack && !b.pose.packOff) { if (tn.packStyle === "brick") drawBrickWorn(b.c, "back", b.k, b.sh[1], b.shW, b.hemY, b.H, b.lw, b.pose.packDy ?? 0); else drawBackpack(b.c, "back", b.k, b.sh[1], b.shW, b.hemY, b.H, b.lw, tn.backpack); } },
    drawTorso: (b: BodyCtx) => { base.torso(b, pal, fit); for (const o of ovs) o.torso?.(b, pal, fit); },
    drawTorsoFront: (b: BodyCtx) => { if (!ovs.some((o) => o.coversFront)) base.front?.(b, pal); for (const o of ovs) o.front?.(b, pal); if (wearPack && !b.pose.packOff) { if (tn.packStyle === "brick") drawBrickWorn(b.c, "front", b.k, b.sh[1], b.shW, b.hemY, b.H, b.lw, b.pose.packDy ?? 0); else drawBackpack(b.c, "front", b.k, b.sh[1], b.shW, b.hemY, b.H, b.lw); } },
    drawShoe: isShoe3(spec.shoes ?? "") ? shoe3(spec.shoes as ShoeKind3, pal) : shoeFor((spec.shoes ?? "sneaker") as ShoeKind, pal),
    hairBack: (h: HeadCtx) => { tucked(h, () => hair.back?.(h, hairCols)); hat?.back?.(h, hatCol, hatTrim); },
    hairFront: (h: HeadCtx) => { tucked(h, () => hair.front?.(h, hairCols)); if (acc.length) drawHairAccessories(h, hair, acc, { ribbon: tn.ribbon ?? C.accent, clip: tn.clip ?? C.accent, band: tn.headband ?? C.accent }); hat?.front(h, hatCol, hatTrim); },
    headExtra: fd.earrings || fd.glasses === "pushed_up" ? (h: HeadCtx) => { if (fd.earrings) drawEarrings(h, tn.earring ?? C.accent, tn.earringGold ?? "#E3B85A"); if (fd.glasses === "pushed_up") drawPushedUp(h, tn.glasses ?? "#1E242D"); } : undefined,
    // seen from behind (pose.back)
    drawTorsoBack: (b: BodyCtx) => { drawTorsoBackView(b, spec.outfit.base === "bare_chest" ? { ...pal, primary: pal.skin, primaryFold: "#DDD6E4" } : pal, fit, { base: spec.outfit.base, overlays: spec.outfit.overlays ?? [], dress: base.dress, pack: wearPack && !b.pose.packOff ? tn.backpack ?? "#D6694A" : undefined }); base.backMotif?.(b, pal); if (spec.outfit.overlays?.includes("cape")) for (const o of ovs) o.back?.({ ...b, k: 0 }, pal); }, // a cape hangs over the back
    headBack: (h: HeadCtx) => { tucked(h, () => { const bk = (BACK_AS3 as Record<string, string>)[spec.hair] ?? spec.hair; if (bk !== "none") drawHairBackView(h, bk, hairCols); }); if (hat) { if (hat.backView) hat.backView(h, hatCol, hatTrim); else { hat.back?.({ ...h, k: 0 }, hatCol, hatTrim); hat.front({ ...h, k: 0 }, hatCol, hatTrim); } } },
  };
  CACHE.set(key, def); return def;
}
void INK;
