// Job lists for the look v2 pictures (workflow look2-h25.yml, docs/look-v2-audit.md). No rendering here.
// usage: node scripts/h25-look2-jobs.mjs pairs   <outDir> [shard of] [only]   the same frame twice: <name>__old.png (lookV2 off) and <name>__new.png (lookV2 on)
//        node scripts/h25-look2-jobs.mjs regress <outDir> [shard of]          plain frames of both episodes, the kit and the Stick3D sheets, to compare with the code before look v2
// only = comma list of groups: cast,vday,vnight,glass,moods,shadow,legacy,legacynear,rooms,outside,episodes,hair,full,ssaa (full = lookV2 true against "full", ssaa = lookV2 true against the same with SSAA)
import path from "node:path";
const [kind, out, shard = "0", of = "1", only = ""] = process.argv.slice(2), dir = path.resolve(out), want = only ? only.split(",") : null, ok = (g) => !want || want.includes(g), pad = (n) => String(n).padStart(2, "0"), J = [];
const VEH = ["hatch", "sedan", "suv", "taxi", "police", "van", "ambulance", "pickup", "truck", "dump", "fire", "bus", "school_bus", "metro", "two_wheels", "small"];
const NAMES = { cast: ["front", "turned", "close", "wide", "reach", "walk", "card_options"], vday: VEH, vnight: VEH, glass: VEH.slice(0, 14), moods: ["cityDay", "golden", "street", "roomNight_living", "roomNight_den", "foggy", "silhouette", "silhouette_forest"], shadow: ["day", "jump", "room", "night", "golden", "cityDay"] };
const LEGACY = ["glb_sedan", "race_car", "sedan", "truck_flatbed", "truck_box"], NEAR = ["glb_sedan_side", "glb_sedan_front", "sedan_front", "flatbed_cab", "box_cab"];
// [name, composition, frame]
const ROOMS = [["taxi_cabin", "H25Scene3-sets", "taxi_cabin3"], ["family_cabin", "H25Scene3-sets", "family_cabin3"], ["beater_cabin", "H25Scene3-sets", "beater_cabin3"], ["rideshare_cabin", "H25Scene3-sets", "rideshare_cabin3"], ["bus_inside", "H25Scene3-sets", "bus3"], ["metro_inside", "H25Scene3-sets", "metro3"], ["bedroom", "FrictionAct1", 2200], ["hallway", "FrictionAct1", 3060], ["garage", "Hybrid25D16x9", 400], ["gym_a", "FrictionAct1", 110], ["gym_fair", "FrictionAct3", 1540], ["kid_room", "LateAct1", 2620], ["class", "LateAct1", 730], ["kitchen", "LateAct2", 200], ["den_night", "LateAct4", 185], ["sofa_flat", "LateAct3", 90]];
const OUTSIDE = [["school_street_wide", "FrictionAct1", 2600], ["school_street_luge", "FrictionAct1", 2690], ["clock_square", "LateAct1", 850], ["sofa_ride", "LateAct3", 868], ["beach", "LateAct3", 1230], ["park", "LateAct3", 560], ["platform", "LateAct5", 60], ["bridge", "LateAct4", 5000], ["tub_on_taxi", "LateAct1", 1560], ["night_chase", "H25Scene3-story", 20]];
const EPISODES = [["late_a1_reveal", "LateAct1", 235], ["late_a4_street", "LateAct4", 2590], ["late_a5_station", "LateAct5", 3350], ["friction_a1_loom", "FrictionAct1", 812], ["friction_a1_smirk", "FrictionAct1", 2310], ["friction_a3_launch", "FrictionAct3", 1530]];
if (kind === "pairs") {
  const { SET_IDS3 } = await (async () => { const { loadKit } = await import("./h25-node.mjs"); return loadKit('export { SET_IDS3 } from "./src/hybrid25d/kit3";', "look2sets"); })(); const setFrame = (s) => { const i = SET_IDS3.indexOf(s); if (i < 0) throw new Error(`no set ${s}`); return i * 30 + 20; };
  const pair = (g, name, comp, frame, scale = 0.5) => { for (const v of ["old", "new"]) J.push({ comp, frame, scale, props: { lookV2: g === "full" ? (v === "new" ? "full" : true) : g === "ssaa" ? (v === "new" ? { ssaa: true } : true) : v === "new" }, out: path.join(dir, `${g}_${name}__${v}.png`) }); };
  for (const g of ["cast", "vday", "vnight", "glass", "moods", "shadow"]) if (ok(g)) NAMES[g].forEach((n, i) => pair(g, `${pad(i + 1)}_${n}`, `Look2Shots-${g}`, i * 30 + 20));
  if (ok("cast")) J.push({ comp: "Look2Strip", frame: 0, scale: 1, out: path.join(dir, "strip_ab.png") });
  if (ok("legacy")) for (let i = 0; i < 10; i++) pair("legacy", `${pad(i + 1)}_${LEGACY[i % 5]}_${i < 5 ? "evening" : "night"}`, "Look2Legacy", i, 0.75);
  if (ok("legacynear")) for (let i = 0; i < 10; i++) pair("legacynear", `${pad(i + 1)}_${NEAR[i % 5]}_${i < 5 ? "evening" : "night"}`, "Look2Legacy", i + 10, 0.75);
  if (ok("hair")) pair("hair", "01_friction_a1_smirk", "FrictionAct1", 2310, 1);
  if (ok("ssaa")) pair("ssaa", "01_taxi_day", "H25Scene3-story-9x16", 40, 1);
  for (const [g, L] of [["rooms", ROOMS], ["outside", OUTSIDE], ["episodes", EPISODES]]) if (ok(g)) L.forEach(([n, comp, f], i) => pair(g, `${pad(i + 1)}_${n}`, comp, typeof f === "string" ? setFrame(f) : f));
  if (ok("full")) [["front", "Look2Shots-cast", 20], ["golden", "Look2Shots-moods", 50], ["street", "Look2Shots-moods", 80], ["taxi_day", "Look2Shots-vday", 110], ["cabin", "H25Scene3-sets", setFrame("taxi_cabin3")], ["kid_room", "LateAct1", 2620], ["gym_a", "FrictionAct1", 110], ["school_street", "FrictionAct1", 2600]].forEach(([n, comp, f], i) => pair("full", `${pad(i + 1)}_${n}`, comp, f));
} else {
  const add = (name, comp, frame, scale = 0.5) => J.push({ comp, frame, scale, out: path.join(dir, `${name}.png`) });
  for (const [n, comp, f] of [...EPISODES, ...ROOMS.filter((r) => typeof r[2] === "number"), ...OUTSIDE]) add(`film_${n}`, comp, f);
  for (const [a, F] of [[1, [60, 1450, 2085]], [2, [900, 1650, 2790]], [3, [1640, 2130, 3320]], [4, [430, 1310, 4190]], [5, [345, 1450, 2510]]]) for (const f of F) add(`late_a${a}_${f}`, `LateAct${a}`, f);
  for (const [a, F] of [[1, [200, 1100, 1900]], [2, [300, 1500]], [3, [700, 5700]], [4, [400, 1800]], [5, [300, 1500]]]) for (const f of F) add(`friction_a${a}_${f}`, `FrictionAct${a}`, f);
  for (const i of [3, 4, 11, 14]) add(`kit_vehicle_${i}`, "H25Scene3-vehicles", i * 30 + 20);
  add("cast_stick3d", "CastLineup", 0); add("cast_h25", "H25CastLineup", 0); add("cast_h25_turn", "H25CastTurnaround", 0); add("cast_late", "LateCastLineup", 0); add("glb_v9", "AssetCheckV9", 0, 1); for (const f of [0, 1, 2]) add(`style_v8_${f}`, "StyleV8", f); for (const f of [0, 1, 3, 4]) add(`props_v9_${f}`, "PropSheetV9", f); add("h25_showcase", "Hybrid25D16x9", 60); add("h25_showcase_v2", "Hybrid25DV2-16x9", 300);
}
const names = [...new Set(J.map((j) => j.out.replace(/__(old|new)\.png$/, "")))]; // both pictures of a pair on the same machine
console.log(JSON.stringify(J.filter((j) => names.indexOf(j.out.replace(/__(old|new)\.png$/, "")) % +of === +shard), null, 1));
