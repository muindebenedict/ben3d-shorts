// Hybrid25D sound 3: the soft effects of a film, read from its Beat[] so every sound sits on the drawing that makes it. Mixed by tools/score.py
// together with ONE low background sound that runs unchanged under the whole video (no music per scene, no sound per room).
//   steps on real footfalls (surface from the set, softer when far away, left / right as on screen), cloth on big arm and body moves, impacts of falls, jumps, punches and catches,
//   a muted swell into motivated transitions. Never two sounds on every word: gestures while talking stay silent.
import type { Beat } from "./showcase";
import type { ActorTrack } from "./performance";
import { pathAt } from "./performance";
import { MAX_STEPS, footfalls } from "./moves3";
import { camAt, CamTrack } from "./runtime";
import { WORLD_FIG_H } from "./metrics";
import { castOf } from "./roles";
import { castPresets } from "./characters";
import { hash } from "./motion";

export type Surface3 = "pavement" | "wood" | "tile" | "carpet" | "grass" | "sand" | "metal";
export type SoundCue = { time_sec: number; sfx_type: string; gain_db: number; pan?: number; dur?: number; auto?: true };
export type SoundPlan = { total: number; bed: true; cues: SoundCue[]; warn: string[] };
const FLOOR: [RegExp, Surface3][] = [[/^street|roof|market|school_street|bus_stop|square|wedding/, "pavement"], [/^(living|kid_room|home_hall|doll|stage|ring|gym|void)/, "wood"], [/^(bedroom|office)/, "carpet"], [/^(park|play|forest)/, "grass"], [/^(beach|sea|moon)/, "sand"], [/^(bus|metro|elevator)/, "metal"]];
export const surfaceOf = (set: string): Surface3 => FLOOR.find(([re]) => re.test(set))?.[1] ?? "tile";
// [seconds after the act starts, sound, dB]: the times are the contact frames of the poses in moves3.ts
const ACT: Record<string, [number, string, number][]> = { take: [[0.1, "cloth", -25]], flinch: [[0.03, "cloth", -24]], dodge: [[0.12, "air_soft", -26], [0.2, "cloth", -25]], sudden_stop: [[0.02, "scuff", -20], [0.1, "cloth", -26]], slip: [[0.03, "scuff", -20], [0.37, "body_fall", -16]], trip: [[0.05, "scuff", -20], [0.16, "cloth", -25]], fall_back: [[0.1, "cloth", -24], [0.5, "body_fall", -16]], fall_fwd: [[0.1, "cloth", -24], [0.5, "body_fall", -16]], faint: [[1.0, "body_fall", -17]], get_up: [[0.2, "cloth", -25], [0.7, "cloth", -27]], land: [[0, "land", -18]], punch: [[0.12, "air_soft", -25], [0.2, "pat", -18]], kick: [[0.12, "air_soft", -25], [0.22, "thud_soft", -19]], throw: [[0.2, "air_soft", -24], [0.22, "cloth", -27]], catch: [[0.27, "pat", -19]], stretch: [[0.2, "cloth", -27]], bow: [[0.15, "cloth", -27]], facepalm: [[0.25, "pat", -23]], celebrate: [[0.05, "cloth", -25]], recoil: [[0.03, "cloth", -24]], lean_in: [[0.1, "cloth", -28]], point_out: [[0.05, "cloth", -28]] };
const EVERY: Record<string, [number, number, string, number]> = { joy_jump: [0.533, 0.467, "land", -20], stomp: [0.3, 0.213, "land", -20] }; // period, contact, sound, dB

/** every soft effect of a list of beats; `off` = actor ids that stay silent */
export const soundPlan = (beats: Beat[], o: { fps?: number; off?: string[]; cast?: Beat["cast"] } = {}): SoundPlan => {
  const fps = o.fps ?? 30, cues: SoundCue[] = [], warn: string[] = []; let total = 0;
  for (const b of beats) { const T = b.from / fps, D = b.dur / fps, surf = surfaceOf(String(b.set)), cam = b.cam as CamTrack | undefined; total = Math.max(total, T + D); let lastCloth = -9;
    const at = (tr: ActorTrack, t: number) => { const p = pathAt(tr.path, t); if (!cam) return { far: 0, pan: 0 }; const c = camAt({ ...cam, shake: undefined }, t, D), f = [c.look[0] - c.pos[0], c.look[2] - c.pos[2]], L = Math.hypot(f[0], f[1]) || 1, x = p[0] - c.pos[0], z = p[2] - c.pos[2], side = (x * -f[1] + z * f[0]) / L, d = Math.hypot(x, p[1] - c.pos[1], z); return { far: Math.max(0, 13 * Math.log10(Math.max(1, d / 5))), pan: Math.max(-0.45, Math.min(0.45, (0.7 * side) / Math.max(1.5, d))) }; };
    const add = (tr: ActorTrack, t: number, k: string, g: number) => { if (t < 0 || t >= D - 0.02) return; if (tr.hide && t >= tr.hide[0] && t < tr.hide[1]) return; const { far, pan } = at(tr, t), gain = g - far; if (gain < -36) return; if (k === "cloth") { if (T + t - lastCloth < 0.8) return; lastCloth = T + t; } cues.push({ time_sec: +(T + t).toFixed(3), sfx_type: k === "land" ? `land_${surf}` : k, gain_db: +gain.toFixed(1), ...(Math.abs(pan) > 0.04 ? { pan: +pan.toFixed(2) } : {}), auto: true }); };
    const walkers = (b.actors ?? []).filter((a) => !a.calm && !o.off?.includes(a.id));
    for (const tr of walkers) { const sd = (tr.seed ?? 5) + tr.id.length;
      if (tr.path.length > 1 && (tr.gait || tr.mode === "walk" || tr.mode === "run")) { const g = tr.gait ?? (tr.mode === "run" ? "jog" : "stroll"), heavy = /sprint|jog|super|heavy|march/.test(g) ? 2.5 : /sneak|tiptoe/.test(g) ? -5 : 0, H = WORLD_FIG_H * (castOf(tr.id, { ...castPresets, ...o.cast, ...b.cast }).scale ?? 1); const ft = footfalls(tr, g, H, 0, D), rate = ft.length > 3 ? (ft.length - 1) / (ft[ft.length - 1] - ft[0]) : 0; if (rate > MAX_STEPS[g] + 0.3) warn.push(`${b.id}: ${tr.id} takes ${rate.toFixed(1)} steps a second (${g}: ${MAX_STEPS[g]} at most): shorter path, longer shot or a faster gait`); ft.forEach((t, i) => add(tr, t, `step_${surf}`, -21 + heavy + 1.6 * (hash(sd + i * 3.1) - 0.5) - (i % 2 ? 0.8 : 0))); }
      for (const a of tr.acts ?? []) { for (const [dt, k, g] of ACT[a.do] ?? []) add(tr, a.t + dt, k, g); const e = EVERY[a.do]; if (e) for (let t = a.t + e[1]; t < a.t + (a.d ?? 1) - 0.05; t += e[0]) add(tr, t, e[2], e[3]); }
      tr.keys.forEach((k, i) => { const p = tr.keys[i - 1]; if (i && p && k.facing !== undefined && p.facing !== undefined && k.facing !== p.facing) add(tr, k.t + 0.08, "cloth", -27); if (i && k.arms && k.arms !== "relaxed" && !tr.speech && !tr.gait) add(tr, k.t + 0.04, "cloth", -28); });
      if (tr.mode === "seated" && hash(sd + b.from * 0.13) < 0.4) add(tr, 0.35 + 0.5 * hash(sd + b.from), "seat_creak", -30); }
    if (b.transition?.in && b.transition.in !== "cut") cues.push({ time_sec: +T.toFixed(3), sfx_type: b.transition.in === "whip" ? "air_soft" : "swell", gain_db: b.transition.in === "whip" ? -23 : -22, ...(b.transition.in === "whip" ? {} : { dur: 0.7 }), auto: true });
    for (const s of cam?.shake ?? []) if (s.kind === "impact" && (s.amp ?? 0) > 0.02) cues.push({ time_sec: +(T + (s.t0 ?? 0)).toFixed(3), sfx_type: "impact_low", gain_db: -18, auto: true }); }
  cues.sort((x, y) => x.time_sec - y.time_sec); return { total: +total.toFixed(3), bed: true, cues, warn };
};
