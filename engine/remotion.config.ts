import { Config } from "@remotion/cli/config";
import fs from "node:fs";
Config.setEntryPoint("./src/index.ts");
// auto-detect a pre-installed headless Chromium (cloud); otherwise Remotion downloads its own
const findShell = () => { const R = "/opt/pw-browsers"; try { const direct = `${R}/chromium_headless_shell`; if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct; for (const d of fs.readdirSync(R)) { const b = `${R}/${d}`; if (!d.startsWith("chromium_headless_shell") || !fs.statSync(b).isDirectory()) continue; const s = fs.readdirSync(b).find((x) => x.startsWith("chrome-headless-shell")); if (!s) continue; const exe = `${b}/${s}/chrome-headless-shell`; if (fs.existsSync(exe)) return exe; } } catch {} return undefined; };
const found = findShell(); if (found) Config.setBrowserExecutable(found);
Config.setVideoImageFormat("jpeg"); Config.setJpegQuality(92);
