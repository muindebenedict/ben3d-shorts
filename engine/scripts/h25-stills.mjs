// Hybrid25D batch stills: bundle ONCE, then render many (comp, frame) stills. Fast local QA without full renders.
// usage: node scripts/h25-stills.mjs <jobs.json> [gl] [parallel browsers: reuses warm browsers, faster, but text can shift by < 1 px; leave out for baseline comparisons]
//   jobs.json = [{ "comp": "Hybrid25D9x16", "frame": 735, "out": "C:/.../x.png", "scale": 0.5 }, ...]
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const eng = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [jobsPath, glArg, parArg] = process.argv.slice(2);
const jobs = JSON.parse(fs.readFileSync(jobsPath, "utf8"));
const gl = glArg ?? (fs.existsSync(path.join(eng, "../.gl-flag")) ? fs.readFileSync(path.join(eng, "../.gl-flag"), "utf8").trim() : "swangle");
const t0 = Date.now(); const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${m}`);
log("bundling");
const serveUrl = await bundle({ entryPoint: path.join(eng, "src/index.ts"), webpackOverride: (c) => c });
log("bundled");
const comps = {}, queue = [...jobs];
const worker = async () => { const puppeteerInstance = parArg ? await openBrowser("chrome", { chromiumOptions: { gl } }) : undefined;
 for (let j = queue.shift(); j; j = queue.shift()) {
  const ck = j.comp + JSON.stringify(j.props ?? {}); // cache per comp AND props: selectComposition bakes inputProps into composition.props
  comps[ck] ??= await selectComposition({ serveUrl, id: j.comp, chromiumOptions: { gl }, inputProps: j.props ?? {}, puppeteerInstance });
  fs.mkdirSync(path.dirname(j.out), { recursive: true });
  const s = Date.now();
  await renderStill({ serveUrl, composition: comps[ck], frame: j.frame, output: j.out, scale: j.scale ?? 1, chromiumOptions: { gl }, inputProps: j.props ?? {}, timeoutInMilliseconds: 120000, puppeteerInstance });
  log(`still ${j.comp} f${j.frame} -> ${path.basename(j.out)} (${Date.now() - s} ms)`);
 }
 await puppeteerInstance?.close({ silent: true }); };
await Promise.all(Array.from({ length: Math.max(1, Number(parArg) || 1) }, worker));
log("done");
