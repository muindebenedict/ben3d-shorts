// Look v2: does a LATER frame of a film look like the same frame drawn alone? Stills draw one frame per tab, a film draws many in one tab: what a frame leaves behind in the graphics card shows only here.
// (24 Dec 2026: a mask pass without lights cost every frame but the first its sun shadows. All stills were fine.)
// usage: node scripts/h25-look2-frames.mjs <outDir> [frames per run = 4]     then: python3 ../tools/look2_frames.py <outDir>
// Writes <case>__film.png (last of the frames, all in one tab), <case>__alone.png (that frame in a fresh tab), and for the shadow test <case>__old.png (lookV2 off) and <case>__plain.png (look v2 with every colour part off).
import { bundle } from "@remotion/bundler";
import { renderFrames, renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";
const eng = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), [outArg, nArg] = process.argv.slice(2), out = path.resolve(outArg), n = Math.max(2, Number(nArg) || 4), gl = "swangle", wait = 600000, scale = 0.5;
const PLAIN = { world: false, ink: 0, bloom: 0, aces: 0, lift: 0, lamps: [], acting: false }; // acting off: the figure stands as in the old look, so its shadow can be compared
// [name, composition, first frame, lookV2, shadow test too]
const CASES = [["figure_day", "Look2Acting", 0, true, true], ["taxi_day", "H25Scene3-story-9x16", 30, true, true], ["police_night", "H25Scene3-story-9x16", 0, true, true], ["ward", "H25Scene3-story-9x16", 120, true, true], ["figure_ssao_soft", "Look2Acting", 0, { ssao: true, softShadows: true }, false], ["old_look", "Look2Acting", 0, false, false]];
fs.mkdirSync(out, { recursive: true }); const t0 = Date.now(), log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${m}`);
const serveUrl = await bundle({ entryPoint: path.join(eng, "src/index.ts"), webpackOverride: (c) => c }); log("bundled");
for (const [name, id, a, lookV2, shadows] of CASES) {
  const base = { serveUrl, chromiumOptions: { gl }, timeoutInMilliseconds: wait }, comp = (p) => selectComposition({ ...base, id, inputProps: p }), props = { lookV2 }, last = a + n - 1, tmp = fs.mkdtempSync(path.join(os.tmpdir(), "look2-frames-"));
  await renderFrames({ ...base, composition: await comp(props), inputProps: props, frameRange: [a, last], concurrency: 1, imageFormat: "png", outputDir: tmp, scale, muted: true, onStart: () => undefined, onFrameUpdate: () => undefined });
  const files = fs.readdirSync(tmp).filter((f) => f.endsWith(".png")).sort((x, y) => Number(/(\d+)\.png$/.exec(x)[1]) - Number(/(\d+)\.png$/.exec(y)[1])); if (files.length !== n) throw new Error(`${name}: ${files.length} frames instead of ${n}`);
  fs.copyFileSync(path.join(tmp, files[n - 1]), path.join(out, `${name}__film.png`)); fs.rmSync(tmp, { recursive: true, force: true });
  const alone = async (v, tag) => renderStill({ ...base, composition: await comp({ lookV2: v }), inputProps: { lookV2: v }, frame: last, output: path.join(out, `${name}__${tag}.png`), scale });
  await alone(lookV2, "alone"); if (shadows) { await alone(false, "old"); await alone(PLAIN, "plain"); } log(name);
}
