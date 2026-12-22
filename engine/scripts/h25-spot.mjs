// Steady-state ms/frame of short bursts of any composition (same clock as h25-bench.mjs: the first 5 frames are not counted).
// usage: node scripts/h25-spot.mjs --frames 24 --md out/spot.md [--gl swangle] <label>:<comp>:<first frame>[:prop=value,prop=value] ...
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, openBrowser } from "@remotion/renderer";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";
const eng = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(`--${k}`); return i >= 0 ? A.splice(i, 2)[1] : d; };
const n = +arg("frames", 24), gl = arg("gl", "swangle"), md = path.resolve(arg("md", "out/spot.md")), WARM = 5;
const serveUrl = await bundle({ entryPoint: path.join(eng, "src/index.ts"), webpackOverride: (c) => c }), browser = await openBrowser("chrome", { chromiumOptions: { gl } }), rows = [];
for (const x of A) { const [label, id, a, kv] = x.split(":"), inputProps = Object.fromEntries((kv ? kv.split(",") : []).map((q) => q.split("=")).map(([k, v]) => [k, v === "true" ? true : v === "false" ? false : v])), composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser, chromiumOptions: { gl }, inputProps }), ts = [], s = Date.now();
  await renderMedia({ serveUrl, composition, codec: "h264", imageFormat: "jpeg", outputLocation: path.join(os.tmpdir(), `spot_${label}.mp4`), frameRange: [+a, +a + n - 1], concurrency: 2, chromiumOptions: { gl }, puppeteerInstance: browser, inputProps, onProgress: ({ renderedFrames }) => { while (ts.length < renderedFrames) ts.push(Date.now()); } });
  const ms = Math.round((ts[ts.length - 1] - ts[WARM]) / (ts.length - 1 - WARM)); rows.push([label, id, +a, ms, Math.round((Date.now() - s) / n)]); console.log(`${label}: ${ms} ms/frame steady`); }
await browser.close({ silent: true }); fs.mkdirSync(path.dirname(md), { recursive: true });
fs.writeFileSync(md, [`### Render speed (${os.cpus()[0]?.model}, ${os.cpus().length} vCPU, ${gl}, concurrency 2, ${n}-frame bursts)`, "", "| burst | comp | from frame | steady ms/frame | incl. setup |", "|---|---|---|---|---|", ...rows.map((r) => `| ${r.join(" | ")} |`), ""].join("\n"));
