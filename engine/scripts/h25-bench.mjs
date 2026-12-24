// Hybrid25D short-burst render benchmark (v1.5 baseline vs v2 looks, same machine, same run).
// Bundles once, opens ONE browser, renders each burst with renderMedia (h264, JPEG frames, swangle, concurrency 2), and
// reports the steady-state ms/frame: time per frame after the first 5 rendered frames, which excludes the per-burst setup
// (tab open + bundle load), so short bursts compare like full renders. Bursts are interleaved per rep (box drift hits
// every variant equally); the median over reps is reported, plus a ratio vs the v1.5 baseline of the same set.
//
// --look2 = the look v2 question instead (docs/look-v2-audit.md): four 9:16 shots at 810x1440 (scale 0.75) with lookV2 off, on (everyday: SSAO, no SSAA, normal shadows) and full (SSAO + SSAA + soft shadows).
//   --shot taxi|chase|ward|close = one of them only; --parts = that shot with single parts instead: without SSAO, with SSAA, with soft shadows.
//
// usage (from engine/): node scripts/h25-bench.mjs [--look2] [--scale 1] [--reps 3] [--frames 30] [--json out/bench.json] [--md out/bench.md] [--gl swangle] [--only k1,k2]
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition, openBrowser } from "@remotion/renderer";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";

const eng = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const reps = Math.max(1, +arg("reps", 3)), nFrames = Math.max(12, +arg("frames", 30)), gl = arg("gl", "swangle");
const jsonOut = path.resolve(arg("json", "out/bench.json")), mdOut = path.resolve(arg("md", "out/bench.md"));
const ONLY = arg("only", "") ? arg("only", "").split(",") : null; // e.g. --only v15_garage,v2_cctv_css,v2_cctv_gl
const WARM = 5; // rendered frames skipped before the steady-state clock starts

const LOOK2 = process.argv.includes("--look2"), scale = +arg("scale", LOOK2 ? 0.75 : 1);
const L2 = [["taxi", "street by day, taxi", "H25Scene3-story-9x16", 30], ["chase", "street at night, police car", "H25Scene3-story-9x16", 0], ["ward", "hospital room", "H25Scene3-story-9x16", 120], ["close", "one figure, close", "Look2Acting-9x16", 20]];
const V2 = [["off", "lookV2 false", false], ["on", "lookV2 true (everyday)", true], ["full", "lookV2 full (+ SSAA, soft shadows)", "full"]];
const PARTS = [V2[0], V2[1], ["noao", "lookV2 true without SSAO", { ssao: false }], ["ssaa", "lookV2 true + SSAA", { ssaa: true }], ["soft", "lookV2 true + soft shadows", { softShadows: true }]];
const SHOT = arg("shot", ""), VARS = process.argv.includes("--parts") ? PARTS : V2, WAIT = 600000; // the slowest frames need far more than the 30 s that Remotion waits by default
// [key, label, comp suffix ("v1" | "v2") or composition id, first frame, props, baseline key]
const BURSTS = LOOK2 ? L2.filter(([k]) => !SHOT || k === SHOT).flatMap(([k, l, comp, a]) => VARS.map(([v, vl, lookV2]) => [`${k}_${v}`, `${l}: ${vl}`, comp, a, { lookV2 }, v === "off" ? null : `${k}_off`])).filter(([k]) => !ONLY || ONLY.includes(k)) : [
  ["v15_court", "v1.5 court", "v1", 30, {}, null],
  ["v2_day", "v2 daylight court", "v2", 30, {}, "v15_court"],
  ["v2_rain_off", "v2 rain beat, rain off", "v2", 300, { fxMode: "off" }, "v15_court"],
  ["v2_rain_svg", "v2 rain beat, SVG rain", "v2", 300, { fxMode: "svg" }, "v15_court"],
  ["v2_rain_gl", "v2 rain beat, GL rain (v2 default)", "v2", 300, { fxMode: "gl" }, "v15_court"],
  ["v15_garage", "v1.5 garage", "v1", 360, {}, null],
  ["v2_cctv_css", "v2 CCTV, CSS blend layers (fxMode svg)", "v2", 420, { fxMode: "svg" }, "v15_garage"],
  ["v2_cctv_gl", "v2 CCTV, WebGL grade (v2 default)", "v2", 420, { fxMode: "gl" }, "v15_garage"],
].filter(([k]) => !ONLY || ONLY.includes(k));
const ASPECTS = LOOK2 ? [[`${Math.round(1080 * scale)}x${Math.round(1920 * scale)}`]] : [["9:16", "Hybrid25D9x16", "Hybrid25DV2-9x16"], ["16:9", "Hybrid25D16x9", "Hybrid25DV2-16x9"]];
const LABEL = Object.fromEntries(BURSTS.map(([k, l]) => [k, l]));
const median = (v) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

const t0 = Date.now(), log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)}s] ${m}`);
log(`bundling (reps ${reps}, ${nFrames} frames per burst, gl ${gl})`);
const serveUrl = await bundle({ entryPoint: path.join(eng, "src/index.ts"), webpackOverride: (c) => c });
const browser = await openBrowser("chrome", { chromiumOptions: { gl } });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "h25-bench-")), runs = [];
for (let rep = 0; rep < reps; rep++) for (const [aspect, v1, v2] of ASPECTS) for (const [key, , comp, a, props] of BURSTS) {
  const id = comp === "v1" ? v1 : comp === "v2" ? v2 : comp, b = a + nFrames - 1;
  const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser, chromiumOptions: { gl }, inputProps: props, ...(LOOK2 ? { timeoutInMilliseconds: WAIT } : {}) });
  const ts = [], s = Date.now();
  await renderMedia({ serveUrl, composition, codec: "h264", imageFormat: "jpeg", outputLocation: path.join(tmp, `${key}.mp4`), frameRange: [a, b], concurrency: 2, scale,
    chromiumOptions: { gl }, puppeteerInstance: browser, inputProps: props, ...(LOOK2 ? { timeoutInMilliseconds: WAIT } : {}), onProgress: ({ renderedFrames }) => { while (ts.length < renderedFrames) ts.push(Date.now()); } });
  const wall = Date.now() - s, steady = (ts[ts.length - 1] - ts[WARM]) / (ts.length - 1 - WARM);
  runs.push({ rep, aspect, key, comp: id, frames: [a, b], props, steady_ms: Math.round(steady), wall_ms_per_frame: Math.round(wall / nFrames), setup_s: +((wall - steady * nFrames) / 1000).toFixed(1) });
  log(`${aspect} ${key} rep ${rep}: steady ${Math.round(steady)} ms/frame (wall ${Math.round(wall / nFrames)})`);
}
await browser.close({ silent: true });
fs.rmSync(tmp, { recursive: true, force: true });

const summary = ASPECTS.map(([aspect]) => {
  const med = Object.fromEntries(BURSTS.map(([key]) => [key, median(runs.filter((r) => r.aspect === aspect && r.key === key).map((r) => r.steady_ms))]));
  return { aspect, rows: BURSTS.map(([key, label, , a, , base]) => ({ key, label, frames: `${a}-${a + nFrames - 1}`, steady_median_ms: med[key],
    reps: runs.filter((r) => r.aspect === aspect && r.key === key).map((r) => r.steady_ms), baseline: base, ratio: base ? +(med[key] / med[base]).toFixed(2) : 1 })) };
});
const runner = { cpu: os.cpus()[0]?.model, vcpus: os.cpus().length, mem_gb: Math.round(os.totalmem() / 2 ** 30), node: process.version,
  os: `${os.type()} ${os.release()}`, sha: process.env.GITHUB_SHA ?? null, ref: process.env.GITHUB_REF ?? null };
fs.mkdirSync(path.dirname(jsonOut), { recursive: true });
fs.writeFileSync(jsonOut, JSON.stringify({ runner, settings: { gl, scale, concurrency: 2, imageFormat: "jpeg", codec: "h264", frames_per_burst: nFrames, warmup_frames: WARM, reps }, summary, runs }, null, 2));

const md = [`## Hybrid25D burst benchmark`, ``,
  `${runner.cpu} (${runner.vcpus} vCPU, ${runner.mem_gb} GB), ${gl}, concurrency 2, JPEG + h264, ${nFrames}-frame bursts, ${reps} reps, steady-state median` +
  (runner.sha ? `, commit \`${runner.sha.slice(0, 7)}\`` : ""), ``,
  LOOK2 ? `Ratio = this burst / the same shot with lookV2 false on this runner.` : `Ratio = this burst / its v1.5 baseline on this runner (v2 court + rain vs v1.5 court, CCTV CSS / GL vs v1.5 garage). Budgets: v1.5 full renders were 144 (9:16) / 168 (16:9) ms/frame.`, ``];
for (const { aspect, rows } of summary) {
  md.push(`### ${aspect}`, ``, `| burst | frames | steady ms/frame (median) | reps | vs baseline |`, `|---|---|---|---|---|`);
  for (const r of rows) md.push(`| ${r.label} | ${r.frames} | ${r.steady_median_ms} | ${r.reps.join(", ")} | ${r.baseline ? `${r.ratio.toFixed(2)} (vs ${LABEL[r.baseline]})` : "baseline"} |`);
  md.push(``);
}
fs.mkdirSync(path.dirname(mdOut), { recursive: true });
fs.writeFileSync(mdOut, md.join("\n"));
console.log(md.join("\n"));
log("done");
