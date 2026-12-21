// Job lists for the cloud stills workflow (.github/workflows/stills-hybrid25d.yml). No rendering here.
// usage: node scripts/h25-qa-jobs.mjs hero <outDir> [n shard, of shards]      -> jobs json on stdout: the Act 1 hero stills, full size
//        node scripts/h25-qa-jobs.mjs sweep <outDir> [n shard, of shards]     -> one half-size still from late in every Act 1 beat
//        node scripts/h25-qa-jobs.mjs regression <outDir>                      -> the 15 v1.5 / v2 baseline stills
import path from "node:path"; import fs from "node:fs";
export const HERO = [["01_loom", 817], ["02_lock_line", 1406], ["03_cut_0", 1557], ["04_cut_300", 1786], ["05_cut_1000", 2013], ["06_street_blur", 2763], ["07_sir", 3055], ["08_yank", 3297], ["09_book_slam", 3410], ["10_sam_line", 3924], ["11_exit_corridor", 2540], ["06b_scooter", 2822]];
// check sheets that are not shots of the act (kept out of the contact sheet): name, composition, frame
export const SHEETS = [["cast_lineup", "H25CastLineup", 0], ["kit_check", "H25KitCheck", 48]];
export const REGRESSION = [...[60, 110, 300, 560, 640, 735, 850].map((f) => ["Hybrid25D16x9", f, 0.5]), ...[735, 640].map((f) => ["Hybrid25D9x16", f, 0.5]), ...[100, 200, 330, 600].map((f) => ["Hybrid25DV2-16x9", f, 0.5]), ["H25RoleLineup", 0, 1], ["H25ExpressionSheet", 0, 1]];
const [kind, out, shard = "0", of = "1"] = process.argv.slice(2), dir = path.resolve(out);
const beats = kind === "sweep" ? JSON.parse(fs.readFileSync(new URL("../../02-videos/friction-ep1/act1_beats.json", import.meta.url), "utf8")).beats : [];
const jobs = kind === "sweep" ? beats.map((b, i) => ({ comp: "FrictionAct1", frame: b.from_frame + Math.round(b.frames * 0.82), out: path.join(dir, `${String(i + 1).padStart(2, "0")}_${b.id}.png`), scale: 0.5 })).filter((_, i) => i % +of === +shard)
  : kind === "hero" ? HERO.filter((_, i) => i % +of === +shard).map(([n, f]) => ({ comp: "FrictionAct1", frame: f, out: path.join(dir, `${n}_f${f}.png`), scale: 1 }))
  : kind === "sheets" ? SHEETS.map(([n, comp, frame]) => ({ comp, frame, out: path.join(dir, `${n}.png`), scale: 1 }))
  : REGRESSION.map(([comp, frame, scale]) => ({ comp, frame, scale, out: path.join(dir, `${comp}_f${frame}.png`) }));
console.log(JSON.stringify(jobs, null, 1));
