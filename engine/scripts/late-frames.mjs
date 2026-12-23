// Length of an act of "Forbidden to be late" in frames, read from the shots themselves (the plan job of film-late-h25.yml compares it with film_a<act>.json).
// usage: node scripts/late-frames.mjs <act> [shots.json]      shots.json = [[id, from, dur], ...] for tools/film_strips.py
import path from "node:path"; import fs from "node:fs"; import { build } from "esbuild"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const eng = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), act = process.argv[2] || "1", tmp = path.join(eng, `node_modules/.cache/late-frames-${act}.cjs`);
const ctx = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === "measureText" ? () => ({ width: 9 }) : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } }), mk = () => ({ width: 9, height: 9, style: {}, getContext: ctx }); globalThis.document = { createElement: mk, createElementNS: mk, fonts: { load: async () => [] } }; globalThis.Path2D ??= class {};
fs.mkdirSync(path.dirname(tmp), { recursive: true }); await build({ entryPoints: [path.join(eng, `src/episodes/late/act${act}.ts`)], bundle: true, format: "cjs", platform: "node", outfile: tmp, logLevel: "error", loader: { ".css": "empty", ".woff": "empty", ".woff2": "empty" }, jsx: "automatic" });
const m = createRequire(import.meta.url)(tmp), beats = m[`ACT${act}`]; let next = 0;
for (const b of beats) { if (b.from !== next) throw new Error(`${b.id} starts at frame ${b.from}, the shot before ends at ${next}`); next = b.from + b.dur; }
if (next !== m[`ACT${act}_FRAMES`]) throw new Error(`the shots end at ${next}, the film at ${m[`ACT${act}_FRAMES`]}`);
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(beats.map((b) => [b.id.replace(/^a\d_/, ""), b.from, b.dur])));
console.log(next);
