// Build the GitHub Actions render matrix: [{ padded, range }] covering frames 0..totalFrames-1 with no gaps or overlaps.
//   node plan-matrix.mjs longform <total_frames> <chunk_size>   (fixed-size chunks)
//   node plan-matrix.mjs short <duration_seconds> <chunks 1|2|3> (even split, totalFrames = ceil(sec * 30))
// Writes total_frames, chunk_count, matrix to $GITHUB_OUTPUT when set; always prints a JSON summary.
import fs from "node:fs";

export const FPS = 30;
const fail = (m) => { console.log(`::error::${m}`); process.exit(1); };
const warn = (m) => console.log(`::warning::${m}`);
const pad = (i) => String(i).padStart(3, "0");

export function planLongform(totalFrames, chunkSize) {
  if (!Number.isInteger(totalFrames) || totalFrames <= 0) throw new Error(`total_frames must be a positive integer (got ${totalFrames})`);
  if (!Number.isInteger(chunkSize) || chunkSize <= 0) throw new Error(`chunk_size must be a positive integer (got ${chunkSize})`);
  const items = [];
  for (let s = 0, i = 0; s < totalFrames; s += chunkSize, i++) items.push({ padded: pad(i), range: `${s}-${Math.min(s + chunkSize, totalFrames) - 1}` });
  return { totalFrames, items };
}

export function planShort(durationSeconds, chunkCount) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) throw new Error(`duration_seconds must be a positive number (got ${durationSeconds})`);
  if (![1, 2, 3].includes(chunkCount)) throw new Error(`chunks must be 1, 2 or 3 (got ${chunkCount})`);
  const totalFrames = Math.ceil(durationSeconds * FPS);
  if (totalFrames < chunkCount) throw new Error(`${totalFrames} frames cannot be split into ${chunkCount} chunks`);
  const items = [];
  for (let i = 0; i < chunkCount; i++) {
    const start = Math.floor((i * totalFrames) / chunkCount);
    const end = Math.floor(((i + 1) * totalFrames) / chunkCount) - 1;
    items.push({ padded: pad(i), range: `${start}-${end}` });
  }
  return { totalFrames, items };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  const [mode, a, b] = process.argv.slice(2);
  let plan;
  try {
    plan = mode === "longform" ? planLongform(Number(a), Number(b)) : mode === "short" ? planShort(Number(a), Number(b)) : fail(`unknown mode ${mode}`);
  } catch (e) { fail(e.message); }
  const n = plan.items.length;
  if (n > 256) fail(`${n} chunks exceeds the 256-job matrix limit: raise chunk_size`);
  if (n > 20) warn(`${n} chunks > 20 concurrent jobs on GitHub Free: the rest queue (slower wall clock, same result)`);
  const out = { total_frames: plan.totalFrames, chunk_count: n, seconds: +(plan.totalFrames / FPS).toFixed(3), matrix: plan.items };
  console.log(JSON.stringify(out, null, 1));
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `total_frames=${plan.totalFrames}\nchunk_count=${n}\nmatrix=${JSON.stringify(plan.items)}\n`);
}
