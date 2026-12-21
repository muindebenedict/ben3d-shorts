// Layout lint for an act manifest: pure projection maths, nothing is rendered, runs in seconds.
//  poster  : a wall poster that is mostly in view must show its whole top edge
//  head    : a speaking or front actor's head must stay inside the frame
//  arrows  : labelled dotted arrows in one beat need clear vertical space between them
//  callout : overlay boxes stay inside the frame and off each other
//  still   : no beat may hold a frame without camera drift or movement
// usage: node scripts/h25-layout-check.mjs            exit 1 when something is wrong
import { build } from "esbuild";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const eng = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), tmp = path.join(eng, "node_modules/.cache/h25-layout.mjs"); fs.mkdirSync(path.dirname(tmp), { recursive: true });
await build({ entryPoints: [path.join(eng, "src/hybrid25d/layoutProbe.ts")], bundle: true, format: "esm", platform: "node", outfile: tmp, logLevel: "error", external: ["remotion", "react", "react-dom", "@remotion/three", "@react-three/fiber"], jsx: "automatic" });
const { camAt, projectPoint, pathAt, POSTERS, ACT2 } = await import(pathToFileURL(tmp).href + `?v=${Date.now()}`), W = 1920, H = 1080, bad = [], note = [];
const HEAD = { sam: 1.42, henderson: 1.62, devon: 1.55, marcus: 1.63, you: 1.48 }, inF = (p, m = 0) => p.visible !== false && p.x > m && p.x < W - m && p.y > m && p.y < H - m;
for (const b of ACT2) { const D = b.dur / 30, seen = new Set(), say = (k, s) => { const key = `${b.id}|${k}`; if (!seen.has(key)) { seen.add(key); bad.push(`${b.id.padEnd(14)} ${k.padEnd(8)} ${s}`); } };
  const box = (b.hud ?? []).filter((h) => ["callout", "bubble", "pop", "share"].includes(h.kind));
  for (const u of [0.04, 0.3, 0.6, 0.96]) { const t = D * u;
    if (b.cam) { const k = camAt(b.cam, t, D), P = (p) => projectPoint(k, W, H, p);
      (POSTERS[b.set] ?? []).forEach((r, i) => { const c = P([r.x, r.y, r.z]), top = [-1, 1].map((s) => P([r.x + (s * r.w) / 2, r.y + r.h / 2, r.z])), low = P([r.x, r.y - r.h / 2, r.z]); if (c.x > 40 && c.x < W - 40 && c.y < H && low.y > 0 && top.some((q) => q.y < 14)) say("poster", `#${i} cut at the top (${Math.round(Math.min(...top.map((q) => q.y)))} px) at ${Math.round(u * 100)}%`); });
      for (const a of b.actors ?? []) { if (a.hide || a.roll) continue; const p = pathAt(a.path, t), ky = [...a.keys].reverse().find((q) => q.t <= t && q.stance)?.stance, dy = ky === "sit_floor" ? 0.72 : ky === "sit_edge" ? 1.35 : HEAD[a.id] ?? 1.5, h = P([p[0], p[1] + dy, p[2]]); const chin = P([p[0], p[1] + dy * 0.72, p[2]]); if (h.x > 0 && h.x < W && h.y < -30 && chin.y > 0) say("head", `${a.id} top of head at ${Math.round(h.y)} px at ${Math.round(u * 100)}%`); if (a.talk?.some(([x, y]) => t >= x && t <= y) && !inF(P([p[0], p[1] + dy * 0.8, p[2]]))) say("head", `${a.id} talks out of frame`); }
      const v = (b.hud ?? []).filter((h) => h.kind === "vectors" && t >= (h.t0 ?? 0)).flatMap((h) => h.list).filter((q) => q.label).map((q) => [q.label, P(q.from), P(q.to)]); for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) if (Math.abs((v[i][1].y + v[i][2].y) / 2 - (v[j][1].y + v[j][2].y) / 2) < 90) say("arrows", `${v[i][0]} / ${v[j][0]}`);
      if (u > 0.5) for (const h of b.hud ?? []) { if (h.kind === "callout" && Array.isArray(h.at) && t < (h.t1 ?? 99) && !inF(P(h.at))) say("callout", `target of "${h.text}" is off screen`); if (h.kind === "vectors") for (const q of h.list) if (![q.from, q.to].some((x) => inF(P(x), 20))) say("arrows", `"${q.label ?? "arrow"}" fully off screen`); } }
    const live = box.filter((h) => t >= (h.t0 ?? 0) && t <= (h.t1 ?? 99) && h.x !== undefined).map((h) => { const L = String(h.text ?? h.a ?? "").split("\n"), f = H * (h.size ?? (h.kind === "bubble" ? 0.05 : 0.046)), w = Math.max(...L.map((q) => q.length)) * f * (h.kind === "pop" ? 0.7 : 0.6) + f * 1.4, hh = L.length * f * 1.2 + f + (h.sub ? f : 0); if (h.kind === "share") { const R = H * h.size; return { h, l: h.x * W - R * 1.2, r: h.x * W + R * 1.2, t: h.y * H - R * 1.8, b: h.y * H + R * 1.8 }; } return { h, l: h.x * W - w / 2, r: h.x * W + w / 2, t: h.y * H - hh / 2, b: h.y * H + hh / 2 }; });
    for (const q of live) if (q.l < 12 || q.r > W - 12 || q.t < 8 || q.b > H - 8) say("callout", `"${String(q.h.text ?? q.h.a).replace(/\n/g, " ")}" leaves the frame (${Math.round(q.l)}..${Math.round(q.r)}, ${Math.round(q.t)}..${Math.round(q.b)})`);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { const a = live[i], c = live[j]; if (a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b) say("callout", `"${a.h.text}" over "${c.h.text}"`); } }
  if (b.set !== "insert" && !b.cam?.shake?.length) say("still", "camera has no drift"); if (D > 6) note.push(`${b.id} ${D.toFixed(1)} s`); }
console.log(bad.length ? bad.join("\n") : "layout clean"); console.log(`${ACT2.length} beats checked, ${bad.length} findings; longest holds: ${note.join(", ") || "none over 6 s"}`); process.exit(bad.length ? 1 : 0);
