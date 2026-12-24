// Look v2: does a LATER frame of a film look like the same frame drawn alone, and do shadows and brightness stay the same over frames 0, 1 and 2 of one tab?
// Stills draw one frame per tab, a film draws many in one tab (one WebGL context): what a frame leaves behind in the graphics card shows only here.
// (24 Dec 2026: a mask pass without lights cost every frame from the third on its sun shadows. All stills were fine.)
// usage: node scripts/h25-look2-frames.mjs <outDir> [--cases a,b] [--spelled-out] [--part all|film|off]     then: python3 ../tools/look2_frames.py <outDir>
//   <case>__f0/f1/f2.png  the first three frames of one tab        <case>__nosun0..2 / __nofig0..2.png  the same frames without sun shadows / without the shadows of the figures: the difference IS the shadow
//   <case>__film.png      the 4th frame of that tab                <case>__alone.png  that frame in a fresh tab
//   <case>__old.png       lookV2 off                               <case>__plain.png  look v2 with every colour part off: shadows must lie where the original has them
//   <case>__big.png       only with "P": the everyday look at full size, to look at
// --spelled-out writes the everyday look as single parts: for a commit where `true` meant less. --part off draws only the pictures without shadows (that commit cannot).
import { bundle } from "@remotion/bundler";
import { renderFrames, renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";
const eng = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; }, out = path.resolve(process.argv[2]), n = 4, gl = "swangle", wait = 600000, scale = 0.5, only = arg("cases", "").split(",").filter(Boolean), part = arg("part", "all");
const PLAIN = { world: false, ink: 0, bloom: 0, aces: 0, lift: 0, lamps: [], ssao: false, acting: false }; // acting off: the figure stands as in the old look, so its shadow can be compared
const EVERY = process.argv.includes("--spelled-out") ? { ssao: true } : true, parts = (v) => (v === true ? {} : v === "full" ? { ssaa: true, softShadows: true } : v);
// [name, composition, first frame, lookV2, tests: s = shadows over three frames, p = place of the shadows against the original, P = the same at full size (1920x1080)]
// figure_day starts at frame 8: on frame 2 the figure turns from three-quarter to front, and a new outline has a new shadow. From 8 to 11 it holds its view.
// ground_day compares at full size and has a crack between gutter and road where the page behind the canvas shows: half-covered pixels were once mixed with black there (25 Dec 2026, OUT in post2.tsx).
const CASES = [["figure_day", "Look2Acting", 8, EVERY, "sp"], ["ground_day", "Look2Shots-shadow", 0, EVERY, "sP"], ["ground_golden", "Look2Shots-shadow", 120, EVERY, "s"], ["taxi_day", "H25Scene3-story-9x16", 30, EVERY, "sp"], ["police_night", "H25Scene3-story-9x16", 0, EVERY, "sp"], ["ward", "H25Scene3-story-9x16", 120, EVERY, "sp"],
  ["ground_full", "Look2Shots-shadow", 0, "full", "s"], ["taxi_full", "H25Scene3-story-9x16", 30, "full", "s"], ["old_look", "Look2Acting", 0, false, ""]].filter((c) => !only.length || only.includes(c[0]));
fs.mkdirSync(out, { recursive: true }); const t0 = Date.now(), log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${m}`);
const serveUrl = await bundle({ entryPoint: path.join(eng, "src/index.ts"), webpackOverride: (c) => c }); log("bundled");
for (const [name, id, a, lookV2, tests] of CASES) {
  const base = { serveUrl, chromiumOptions: { gl }, timeoutInMilliseconds: wait }, group = /^Look2Shots-(.*)/.exec(id)?.[1], P = (v) => ({ lookV2: v, ...(group ? { group } : {}) }), comp = (v) => selectComposition({ ...base, id, inputProps: P(v) }), last = a + n - 1, file = (tag) => path.join(out, `${name}__${tag}.png`);
  const tab = async (v, count) => { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "look2-frames-")); await renderFrames({ ...base, composition: await comp(v), inputProps: P(v), frameRange: [a, a + count - 1], concurrency: 1, imageFormat: "png", outputDir: tmp, scale, muted: true, onStart: () => undefined, onFrameUpdate: () => undefined });
    const files = fs.readdirSync(tmp).filter((f) => f.endsWith(".png")).sort((x, y) => Number(/(\d+)\.png$/.exec(x)[1]) - Number(/(\d+)\.png$/.exec(y)[1])); if (files.length !== count) throw new Error(`${name}: ${files.length} frames instead of ${count}`); return { get: (i, tag) => fs.copyFileSync(path.join(tmp, files[i]), file(tag)), done: () => fs.rmSync(tmp, { recursive: true, force: true }) }; };
  const alone = async (v, tag, size = scale) => renderStill({ ...base, composition: await comp(v), inputProps: P(v), frame: last, output: file(tag), scale: size });
  if (part !== "off") { const T = await tab(lookV2, n); [0, 1, 2].forEach((i) => T.get(i, `f${i}`)); T.get(n - 1, "film"); T.done(); await alone(lookV2, "alone"); if (/p/i.test(tests)) { const size = tests.includes("P") ? 1 : scale; await alone(false, "old", size); await alone(PLAIN, "plain", size); if (size === 1) await alone(lookV2, "big", 1); } }
  if (part !== "film" && tests.includes("s")) for (const [tag, noShadows] of [["nosun", "sun"], ["nofig", "figures"]]) { const T = await tab({ ...parts(lookV2), noShadows }, 3); [0, 1, 2].forEach((i) => T.get(i, `${tag}${i}`)); T.done(); }
  log(name);
}
