// Screen-space probe for staging a beat: where each actor's feet, hands, shoes and pack land on the 1920x1080 frame,
// plus any world point you name (a handle, a desk edge). Pure maths, nothing is rendered, runs in about a second.
// Puppets are cylindrical billboards (Puppet3D: yaw toward the camera), so rig offsets turn with the camera here.
// usage: node scripts/h25-probe.mjs <beat id> <t,t,...> [--pt name=x,y,z ...] [--world]     (t = seconds into the beat; --world adds rig points in metres)
import { build } from "esbuild";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const eng = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), tmp = path.join(eng, "node_modules/.cache/h25-probe.mjs"); fs.mkdirSync(path.dirname(tmp), { recursive: true });
await build({ entryPoints: [path.join(eng, "src/hybrid25d/layoutProbe.ts")], bundle: true, format: "esm", platform: "node", outfile: tmp, logLevel: "error", external: ["remotion", "react", "react-dom", "@remotion/three", "@react-three/fiber"], jsx: "automatic" });
const { camAt, projectPoint, pathAt, resolveActor, partPoint, handPoint, castOf, WORLD_FIG_H, FRICTION_CAST, ACT2: A2, ACT3 } = await import(pathToFileURL(tmp).href + `?v=${Date.now()}`), ACT2 = process.env.H25_ACT === "3" ? ACT3 : A2, W = 1920, H = 1080;
const [id, ts = "0"] = process.argv.slice(2), b = ACT2.find((x) => x.id === id); if (!b) { console.error(`no beat ${id}`); process.exit(1); }
const pts = []; process.argv.forEach((a, i) => { if (a === "--pt") { const [n, v] = process.argv[i + 1].split("="); pts.push([n, v.split(",").map(Number)]); } });
const D = b.dur / 30, WORLD = process.argv.includes("--world"), f = (p) => `${String(Math.round(p.x)).padStart(5)},${String(Math.round(p.y)).padStart(5)}${p.visible === false ? " (behind)" : ""}${WORLD && p.wp ? ` [${p.wp.map((v) => v.toFixed(3))}]` : ""}`;
for (const t of ts.split(",").map(Number)) { const k = camAt(b.cam, t, D), P = (p) => projectPoint(k, W, H, p); console.log(`${b.id} t=${t.toFixed(2)}  cam ${k.pos.map((v) => v.toFixed(2))} -> ${k.look.map((v) => v.toFixed(2))}`);
  for (const a of b.actors ?? []) { const d = castOf(a.id, FRICTION_CAST), S = d.scale * WORLD_FIG_H, r = resolveActor(a, t, { scale: d.scale, hipY: d.P.hipY, leg: d.P.thigh + d.P.shin, ank: d.P.shoeH * 0.62, cam: [k.pos[0], k.pos[2]] }), p = r.pos;
    const yaw = Math.atan2(k.pos[0] - p[0], k.pos[2] - p[2]), rl = r.roll ?? 0, at = ([x0, y0]) => { const hx = x0 * Math.cos(rl) - y0 * Math.sin(rl), hy = x0 * Math.sin(rl) + y0 * Math.cos(rl); const wp = [p[0] + Math.cos(yaw) * hx * S, p[1] + hy * S, p[2] - Math.sin(yaw) * hx * S]; return { ...P(wp), wp }; };
    const row = [["feet", P(p)], ["hand_near", at(handPoint(d, r.pose, "near"))], ["hand_far", at(handPoint(d, r.pose, "far"))], ["shoe_near", at(partPoint(d, r.pose, "shoe_near"))], ["shoe_far", at(partPoint(d, r.pose, "shoe_far"))], ["pack", at(partPoint(d, r.pose, "pack"))], ["head", at([0, (d.top ?? 1.05) * 0.86])]];
    console.log(`  ${a.id.padEnd(8)} pos ${p.map((v) => v.toFixed(2))} roll ${rl.toFixed(2)}  ` + row.map(([n, q]) => `${n} ${f(q)}`).join(" | ")); }
  for (const it of (b.items ?? []).filter((x) => x.kind === "sprite" && x.path)) { const q = pathAt(it.path, t); console.log(`  sprite ${it.art.padEnd(5)} ${f({ ...P(q), wp: q })}`); }
  for (const [n, v] of pts) console.log(`  ${n.padEnd(10)} ${f(P(v))}`); }
