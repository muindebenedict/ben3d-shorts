// Job lists for the kit 3 check (workflow stills-h25-kit.yml). No rendering here.
// usage: node scripts/h25-kit3-jobs.mjs kit <outDir> [shard of] [only]   -> check sheets and scene stills (only = comma list: pages,sets,vehicles,fx,animals,devices,cams,story,port)
//        node scripts/h25-kit3-jobs.mjs ep1 <outDir> [shard of]          -> 24 stills over Episode 1 acts 1-5 for the pixel regression against main
import path from "node:path"; import fs from "node:fs";
const [kind, out, shard = "0", of = "1", only = ""] = process.argv.slice(2), dir = path.resolve(out), src = fs.readFileSync(new URL("../src/Root.tsx", import.meta.url), "utf8"), want = only ? only.split(",") : null, ok = (g) => !want || want.includes(g);
const N = JSON.parse(fs.readFileSync(new URL("./h25-kit3-counts.json", import.meta.url), "utf8")); // written by hand when a sheet grows; Kit3Check.tsx throws if it does not match
void src;
const pad = (n) => String(n).padStart(2, "0"), J = [];
if (kind === "kit") {
  if (ok("pages")) for (let p = 0; p < N.pages; p++) J.push({ comp: `H25Sheet3-${p}`, frame: 0, scale: 1, out: path.join(dir, `sheet_${pad(p)}.png`) });
  for (const g of ["sets", "vehicles", "fx", "animals", "devices", "cams", "story"]) if (ok(g)) for (let i = 0; i < N[g]; i++) J.push({ comp: `H25Scene3-${g}`, frame: i * 30 + 20, scale: 0.5, out: path.join(dir, `${g}_${pad(i + 1)}.png`) });
  if (ok("port")) { for (const [g, L] of [["sets", [0, 3, 6, 9, 15, 20]], ["cams", [0, 3, 4, 6, 7, 10]], ["devices", [1, 5, 7, 8, 9, 13]], ["story", [0, 1, 3, 7]]]) for (const i of L) J.push({ comp: `H25Scene3-${g}-9x16`, frame: i * 30 + 20, scale: 0.4, out: path.join(dir, `port_${g}_${pad(i + 1)}.png`) }); }
} else {
  for (const a of [1, 2, 3, 4, 5]) { const { beats } = JSON.parse(fs.readFileSync(new URL(`../../02-videos/friction-ep1/act${a}_beats.json`, import.meta.url), "utf8")), n = 5; for (let i = 0; i < n; i++) { const b = beats[Math.floor(((i + 0.5) / n) * beats.length)]; J.push({ comp: `FrictionAct${a}`, frame: b.from_frame + Math.round(b.frames * 0.6), scale: 0.5, out: path.join(dir, `a${a}_${b.id}.png`) }); } }
}
console.log(JSON.stringify(J.filter((_, i) => i % +of === +shard), null, 1));
