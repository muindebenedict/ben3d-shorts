// Job lists for the cloud stills workflow (.github/workflows/stills-hybrid25d.yml). No rendering here.
// usage: node scripts/h25-qa-jobs.mjs hero <outDir> [n shard, of shards]      -> jobs json on stdout: the Act 1 hero stills, full size
//        node scripts/h25-qa-jobs.mjs sweep <outDir> [n shard, of shards]     -> one half-size still from late in every Act 1 beat
//        node scripts/h25-qa-jobs.mjs regression <outDir>                      -> the 15 v1.5 / v2 baseline stills
//        H25_ACT=3 node scripts/h25-qa-jobs.mjs hero|sweep|sheets <outDir>    -> the same lists for Act 3
//        H25_ACT=2 node scripts/h25-qa-jobs.mjs fixes <outDir>                 -> full-size stills at the moments a patch pass changed (FIX2, absolute seconds)
import path from "node:path"; import fs from "node:fs";
export const HERO = [["01_loom", 817], ["02_lock_line", 1406], ["03_cut_0", 1557], ["04_cut_300", 1786], ["05_cut_1000", 2013], ["06_street_blur", 2763], ["07_sir", 3055], ["08_yank", 3297], ["09_book_slam", 3410], ["10_sam_line", 3924], ["11_exit_corridor", 2540], ["06b_scooter", 2822]];
// Act 2 heroes are named by beat + a fraction of the beat, so they follow the manifest when a cut moves
export const HERO2 = [["pen_pinch", 0.5], ["forehead", 0.5], ["blueprint", 0.7], ["slide_off", 0.78], ["puck", 0.5], ["marcus_hero", 0.8], ["red_sole", 0.85], ["drift", 0.75], ["newton", 0.8], ["opposite", 0.86], ["slap", 0.7], ["anchor", 0.85], ["golden", 0.85], ["filming", 0.6], ["past_hen", 0.55], ["thermos", 0.8], ["four_percent", 0.8], ["two_inches", 0.9], ["dark_circles", 0.7], ["stamp_214", 0.8], ["finger_gun", 0.7], ["haul", 0.8]];
// Act 3 heroes (pre-production stills, beat + fraction): one per key moment, every new set, prop and cutaway
export const HERO3 = [["gym_wide", 0.6], ["ramp_tilt", 0.8], ["volcano_hero", 0.6], ["wedge_macro", 0.8], ["cheap_seats", 0.6], ["bubble_booth", 0.8], ["hoop_dip", 0.75], ["glider_launch", 0.7], ["two_inches", 0.8], ["thrilling", 0.6], ["push_off", 0.33], ["glide", 0.5], ["spin_circle", 0.6], ["land", 0.85],
  ["crowd_erupts", 0.5], ["big_bow", 0.5], ["fun_trick", 0.85], ["clown", 0.6], ["notebook_shut", 0.7], ["cover", 0.6], ["behind_thermos", 0.85], ["sam_built", 0.8], ["sneeze", 0.6], ["tidal_wave", 0.7], ["cut_10", 0.7], ["heels_out", 0.5], ["up_the_ramp", 0.92], ["crack", 0.3], ["lurch", 0.7], ["erupts", 0.6], ["aim_all", 0.7], ["behind_you", 0.6]];
// Act 2 patch pass 2: the nine diagnosed moments (name, absolute seconds of the act). Each still proves one fix.
export const FIX2 = [["01a_pen_ink_kept", 11.55], ["01b_pen_skid", 12.3], ["02a_chair_lands", 41.75], ["02b_chair_down_idea", 46.0], ["02c_chair_down_nobody", 57.6], ["03_homework_bubble", 44.2], ["04a_bag_waits", 50.6], ["04b_bag_scooped", 51.3], ["04c_slide_aisle", 53.2], ["04d_door_exit", 55.4],
  ["05_newton_pills", 97.6], ["06a_hand_on_handle", 101.9], ["06b_yank_crack", 102.75], ["06c_kick_push", 104.8], ["06d_slide_back", 105.25], ["07_space_for_books", 111.2], ["08a_tape_before_card", 172.1], ["08b_tape_with_card", 173.6], ["09_units", 210.6]];
// check sheets that are not shots of the act (kept out of the contact sheet): name, composition, frame
export const SHEETS = [["cast_lineup", "H25CastLineup", 0], ["kit_check", "H25KitCheck", 48]];
export const SHEETS2 = [["cutaway_backpack", "H25CutawayCheck", 66], ["cutaway_tape", "H25CutawayCheck", 156], ["cutaway_marcus", "H25CutawayCheck", 246], ["cast_lineup", "H25CastLineup", 0]];
export const SHEETS3 = [["cast_lineup", "H25CastLineup", 0]];
export const REGRESSION = [...[60, 110, 300, 560, 640, 735, 850].map((f) => ["Hybrid25D16x9", f, 0.5]), ...[735, 640].map((f) => ["Hybrid25D9x16", f, 0.5]), ...[100, 200, 330, 600].map((f) => ["Hybrid25DV2-16x9", f, 0.5]), ["H25RoleLineup", 0, 1], ["H25ExpressionSheet", 0, 1]];
const [kind, out, shard = "0", of = "1"] = process.argv.slice(2), dir = path.resolve(out), ACT = ["2", "3"].includes(process.env.H25_ACT) ? process.env.H25_ACT : "1";   // H25_ACT=2|3 -> hero / sweep / sheets of that act
const beats = kind === "sweep" || ACT !== "1" ? JSON.parse(fs.readFileSync(new URL(`../../02-videos/friction-ep1/act${ACT}_beats.json`, import.meta.url), "utf8")).beats : [];
const at = (id, u) => { const b = beats.find((x) => x.id === id); if (!b) throw new Error(`no beat ${id}`); return b.from_frame + Math.round(b.frames * u); };
const HEROES = ACT !== "1" ? (ACT === "3" ? HERO3 : HERO2).map(([id, u], i) => [`${String(i + 1).padStart(2, "0")}_${id}`, at(id, u)]) : HERO, COMP = `FrictionAct${ACT}`;
const jobs = kind === "sweep" ? beats.map((b, i) => ({ comp: COMP, frame: b.from_frame + Math.round(b.frames * 0.82), out: path.join(dir, `${String(i + 1).padStart(2, "0")}_${b.id}.png`), scale: 0.5 })).filter((_, i) => i % +of === +shard)
  : kind === "hero" ? HEROES.filter((_, i) => i % +of === +shard).map(([n, f]) => ({ comp: COMP, frame: f, out: path.join(dir, `${n}_f${f}.png`), scale: 1 }))
  : kind === "fixes" ? FIX2.map(([n, s]) => ({ comp: COMP, frame: Math.round(s * 30), out: path.join(dir, `${n}_f${Math.round(s * 30)}.png`), scale: 1 }))
  : kind === "act1" ? [...HERO.map(([n, f]) => ["FrictionAct1", f, n]), ...SHEETS.map(([n, c, f]) => [c, f, n])].map(([comp, frame, n]) => ({ comp, frame, scale: 0.5, out: path.join(dir, `${n}.png`) }))   // approved Act 1 stills, for the regression
  : kind === "sheets" ? (ACT === "2" ? SHEETS2 : ACT === "3" ? SHEETS3 : SHEETS).map(([n, comp, frame]) => ({ comp, frame, out: path.join(dir, `${n}.png`), scale: 1 }))
  : REGRESSION.map(([comp, frame, scale]) => ({ comp, frame, scale, out: path.join(dir, `${comp}_f${frame}.png`) }));
console.log(JSON.stringify(jobs, null, 1));
