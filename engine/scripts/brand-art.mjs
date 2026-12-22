// Channel art: bundles src/hybrid25d/brand/youBrand.ts, draws it on a canvas in headless Chrome and saves PNGs.
// usage: node scripts/brand-art.mjs <outDir> <node_modules with esbuild + fonts>   (runs on GitHub Actions, tag `brand-*`)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";

const out = path.resolve(process.argv[2] ?? "out/brand"), mods = path.resolve(process.argv[3] ?? "node_modules");
mkdirSync(out, { recursive: true });
const esbuild = createRequire(path.join(mods, "x.js"))("esbuild");
const js = esbuild.buildSync({ entryPoints: ["src/hybrid25d/brand/youBrand.ts"], bundle: true, write: false, format: "iife", target: "chrome120" }).outputFiles[0].text;
const fontFile = (pkg) => { const d = path.join(mods, "@fontsource", pkg, "files"); return path.join(d, readdirSync(d).find((f) => /latin-400-normal\.woff2$/.test(f) && !/latin-ext/.test(f))); };
const chrome = process.env.CHROME ?? "google-chrome";
const jobs = [
  { name: "profile_beam", w: 2048, h: 2048, font: "caveat-brush", draw: 'Y.drawProfile(c, 2048, "beam")' },
  { name: "profile_warm", w: 2048, h: 2048, font: "caveat-brush", draw: 'Y.drawProfile(c, 2048, "warm")' },
  { name: "banner_brush", w: 2560, h: 1440, font: "caveat-brush", draw: "Y.drawBanner(c)" },
  { name: "banner_script", w: 2560, h: 1440, font: "pacifico", draw: "Y.drawBanner(c)" },
];
for (const j of jobs) {
  const b64 = readFileSync(fontFile(j.font)).toString("base64"), html = path.join(out, `${j.name}.html`);
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:Hand;src:url(data:font/woff2;base64,${b64}) format("woff2")}</style><body><pre id="o">WAIT</pre><script>${js.replace(/<\/script/g, "<\\/script")}</script><script>
  (async()=>{const o=document.getElementById("o");try{await document.fonts.load("80px Hand","subscribe");const v=document.createElement("canvas");v.width=${j.w};v.height=${j.h};const c=v.getContext("2d"),Y=globalThis.YOU_BRAND;${j.draw};o.textContent=v.toDataURL("image/png")}catch(e){o.textContent="ERR "+e.stack}})()</script>`);
  const dom = execFileSync(chrome, ["--headless=new", "--no-sandbox", "--disable-gpu", "--virtual-time-budget=15000", "--dump-dom", `file://${html}`], { maxBuffer: 1 << 29 }).toString();
  const m = dom.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)<\/pre>/);
  if (!m) { console.error(j.name, (dom.match(/<pre id="o">([\s\S]{0,800})/) ?? [])[1]); process.exit(1); }
  writeFileSync(path.join(out, `${j.name}.png`), Buffer.from(m[1], "base64")); console.log("ok", j.name);
}
