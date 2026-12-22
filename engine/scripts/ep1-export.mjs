// Friction episode: manifest -> 02-videos/friction-ep1/act<N>_beats.json (timing map) + act<N>_sfx.json (cue list for
// tools/audio_mix.py). usage: node scripts/ep1-export.mjs [1|2|3]   (the manifest act<N>.ts stays the only source of truth)
import { build } from "esbuild";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const N = process.argv[2] ?? "1", eng = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), out = path.join(eng, "../02-videos/friction-ep1"), tmp = path.join(eng, `node_modules/.cache/ep1-act${N}.mjs`);
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(path.dirname(tmp), { recursive: true });
await build({ entryPoints: [path.join(eng, `src/episodes/friction/act${N}.ts`)], bundle: true, format: "esm", platform: "node", outfile: tmp, logLevel: "error" });
const M = await import(pathToFileURL(tmp).href + `?v=${Date.now()}`), ACT = M[`ACT${N}`], FRAMES = M[`ACT${N}_FRAMES`];
const r = (x) => Math.round(x * 1000) / 1000, wp = path.join(out, `act${N}_words.json`), words = fs.existsSync(wp) ? JSON.parse(fs.readFileSync(wp, "utf8")) : [];
let prev = 0; const beats = ACT.map((b) => { if (b.from !== prev) throw new Error(`gap at ${b.id}`); prev = b.from + b.dur; const t0 = b.from / 30, t1 = prev / 30;
  return { id: b.id, start_sec: r(t0), end_sec: r(t1), from_frame: b.from, frames: b.dur, set: b.set, actors: (b.actors ?? []).map((a) => a.id), items: (b.items ?? []).map((i) => i.art ?? i.kind), hud: (b.hud ?? []).map((h) => h.kind),
    voice: words.filter((w) => w.t0 >= t0 - 0.02 && w.t0 < t1 - 0.02).map((w) => w.w.trim()).join(" "),
    mouth: (b.actors ?? []).flatMap((a) => (a.talk ?? []).map(([x, y]) => ({ actor: a.id, start_sec: r(t0 + x), end_sec: r(t0 + y) }))), sfx: (b.sfx ?? []).map((c) => ({ time_sec: r(t0 + c.t), sfx_type: c.type })) }; });
if (prev !== FRAMES) throw new Error(`manifest ends at ${prev}, expected ${FRAMES}`);
const cues = ACT.flatMap((b) => (b.sfx ?? []).map((c) => ({ time_sec: r(b.from / 30 + c.t), sfx_type: c.type, gain_db: c.gain_db ?? -14, ...(c.dur ? { dur: c.dur } : {}) }))).sort((a, b) => a.time_sec - b.time_sec);
fs.writeFileSync(path.join(out, `act${N}_beats.json`), JSON.stringify({ audio: M[`ACT${N}_AUDIO`] ?? `audio/0${N}_act${N}.mp3`, fps: 30, frames: FRAMES, beats }, null, 1)); fs.writeFileSync(path.join(out, `act${N}_sfx.json`), JSON.stringify(cues, null, 1));
console.log(`${beats.length} beats, ${cues.length} sfx cues, ${prev} frames -> ${out}`);
