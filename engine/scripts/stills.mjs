// usage: node stills.mjs <engineDir> <compId> <outDir> <scale> <frame,frame,...>
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs"; import path from "node:path";
const [eng, id, out, scale, list] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(eng, "src/index.ts"), webpackOverride: (c) => c });
const findShell = () => { const R = "/opt/pw-browsers"; try { const direct = `${R}/chromium_headless_shell`; if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct; for (const d of fs.readdirSync(R)) { const b = `${R}/${d}`; if (!d.startsWith("chromium_headless_shell") || !fs.statSync(b).isDirectory()) continue; const s = fs.readdirSync(b).find((x) => x.startsWith("chrome-headless-shell")); if (!s) continue; const exe = `${b}/${s}/chrome-headless-shell`; if (fs.existsSync(exe)) return exe; } } catch {} return undefined; };
const pw = findShell();
const gl = fs.readFileSync(path.join(eng, "../.gl-flag"), "utf8").trim();
const timeoutInMilliseconds = 300000; // slow GLB/texture loads must not time out
const composition = await selectComposition({ serveUrl, id, browserExecutable: pw, chromiumOptions: { gl }, timeoutInMilliseconds });
for (const fr of list.split(",").map(Number)) {
  await renderStill({ serveUrl, composition, frame: fr, output: path.join(out, `f${String(fr).padStart(4, "0")}.png`), scale: Number(scale), browserExecutable: pw, chromiumOptions: { gl }, timeoutInMilliseconds });
  console.log("still", fr);
}
