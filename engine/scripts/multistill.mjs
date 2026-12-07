// usage: node multistill.mjs <engineDir> <outDir> <scale> <comp:f,f> [<comp:f,f> ...]
// Bundles ONCE and renders stills of several compositions (regression checks, contact sheets). Files: <outDir>/<comp>-f<frame>.png
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs"; import path from "node:path";
const [eng, out, scale, ...jobs] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(eng, "src/index.ts"), webpackOverride: (c) => c });
const findShell = () => { const R = "/opt/pw-browsers"; try { const direct = `${R}/chromium_headless_shell`; if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct; for (const d of fs.readdirSync(R)) { const b = `${R}/${d}`; if (!d.startsWith("chromium_headless_shell") || !fs.statSync(b).isDirectory()) continue; const s = fs.readdirSync(b).find((x) => x.startsWith("chrome-headless-shell")); if (!s) continue; const exe = `${b}/${s}/chrome-headless-shell`; if (fs.existsSync(exe)) return exe; } } catch {} return undefined; };
const pw = findShell();
const gl = fs.readFileSync(path.join(eng, "../.gl-flag"), "utf8").trim();
for (const job of jobs) {
  const [id, list] = job.split(":");
  const composition = await selectComposition({ serveUrl, id, browserExecutable: pw, chromiumOptions: { gl } });
  for (const fr of list.split(",").map(Number)) {
    const t0 = Date.now();
    await renderStill({ serveUrl, composition, frame: fr, output: path.join(out, `${id}-f${String(fr).padStart(4, "0")}.png`), scale: Number(scale), browserExecutable: pw, chromiumOptions: { gl } });
    console.log("still", id, fr, ((Date.now() - t0) / 1000).toFixed(1) + "s");
  }
}
