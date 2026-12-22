// Readable beat sheet of an act, generated from the manifest export so it can never drift from the shots.
// usage: node scripts/h25-beatsheet.mjs 2 > <somewhere>.md      (run scripts/ep1-export.mjs 2 first)
import fs from "node:fs";
const N = process.argv[2] ?? "2", dir = new URL("../../02-videos/friction-ep1/", import.meta.url), rd = (f) => JSON.parse(fs.readFileSync(new URL(f, dir), "utf8"));
const { beats, frames, audio } = rd(`act${N}_beats.json`), clue = rd(`act${N}_shots.json`), mm = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const miss = beats.filter((b) => !clue.shots[b.id]).map((b) => b.id), old = Object.keys(clue.shots).filter((k) => !beats.some((b) => b.id === k)); if (miss.length || old.length) throw new Error(`act${N}_shots.json: missing ${miss}; stale ${old}`);
const L = [`# Act ${N} beat sheet`, "", `Voice: \`${audio}\` (${(frames / 30).toFixed(2)} s, single narrator). ${beats.length} shots, ${frames} frames, average shot ${(frames / 30 / beats.length).toFixed(1)} s.`, ""];
for (const sec of clue.sections) { L.push(`## ${sec.title}`, "", "| # | Time | Voice | On screen | Visual clue |", "|---|---|---|---|---|"); const a = beats.findIndex((b) => b.id === sec.from), z = beats.findIndex((b) => b.id === sec.to); for (let i = a; i <= z; i++) { const b = beats[i], [shot, hint] = clue.shots[b.id]; L.push(`| ${i + 1} | ${mm(b.start_sec)} to ${mm(b.end_sec)} | ${b.voice || "(no words)"} | ${shot} | ${hint || ""} |`); } L.push(""); }
console.log(L.join("\n"));
