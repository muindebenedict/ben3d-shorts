// Act 3 patch overlay (registry.ts): "measure" = a dimension bracket drawn on the 3D world that grows with the thing it measures.
import React from "react";
import { registerHud, HudProps } from "./registry";
import type { V3 } from "./runtime";
import { INK } from "./palette";
import { clamp01, easeOutBack, lerp, keyedSeg } from "./motion";

const FONT = "Inter, Arial, sans-serif";
/** o: from, to (world: start tick, full travel), run [{t,v}] + max (travel so far, the same keys as the item), tick (m, half height of the ticks), t0 (bracket), t1, tc (chip), text, sub, col, dx, dy (chip centre from the bracket middle, fractions of w / h) */
const Measure: React.FC<HudProps> = ({ o, t, w, h, proj, metre }) => { if (t < o.t0 || t > o.t1) return null; const k = clamp01(keyedSeg(o.run, t) / o.max), a = o.from as V3, b = o.to as V3, live: V3 = [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], A = proj(a), B = proj(live), E = proj(b), s = metre(a), T = (o.tick ?? 0.012) * s, col = o.col ?? "#4F8F5B", lw = h * 0.0075;
  const L = Math.hypot(E.x - A.x, E.y - A.y) || 1, ux = (E.x - A.x) / L, uy = (E.y - A.y) / L, nx = -uy, ny = ux, len = Math.hypot(B.x - A.x, B.y - A.y), e = easeOutBack(clamp01((t - o.t0) / 0.2)), hs = Math.min(h * 0.02, len * 0.45), fs = h * (o.size ?? 0.046), pop = easeOutBack(clamp01((t - (o.tc ?? o.t0)) / 0.22)), cx = (A.x + E.x) / 2 + (o.dx ?? 0) * w, cy = (A.y + E.y) / 2 + (o.dy ?? 0.16) * h;
  const tick = (p: { x: number; y: number }, m: number) => `M ${p.x - nx * T * m} ${p.y - ny * T * m} L ${p.x + nx * T * m} ${p.y + ny * T * m}`, head = (p: { x: number; y: number }, d: 1 | -1) => `M ${p.x - d * ux * hs + nx * hs * 0.7} ${p.y - d * uy * hs + ny * hs * 0.7} L ${p.x} ${p.y} L ${p.x - d * ux * hs - nx * hs * 0.7} ${p.y - d * uy * hs - ny * hs * 0.7}`;
  const d = `${tick(A, e)} ${tick(B, e)} M ${A.x} ${A.y} L ${B.x} ${B.y} ${len > h * 0.035 ? head(A, -1) + " " + head(B, 1) : ""}`, bw = Math.max(String(o.text).length * fs * 0.64, String(o.sub ?? "").length * fs * 0.37) + fs * 1.5, bh = fs * (o.sub ? 2.45 : 1.8), top = cy - bh / 2, mx = (A.x + E.x) / 2, my = (A.y + E.y) / 2;
  return <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}><g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={INK} strokeWidth={lw * 2.4} /><path d={d} stroke={col} strokeWidth={lw * 1.15} /></g>
    {o.text && pop > 0.01 ? <><g stroke={INK} strokeWidth={lw * 0.75} strokeDasharray={`0 ${lw * 1.9}`} strokeLinecap="round"><line x1={mx} y1={my + lw * 2.4} x2={lerp(mx, cx, 0.9)} y2={top} /></g><g transform={`translate(${cx},${cy}) scale(${pop})`}><rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={fs * 0.36} fill="#FFFDF6" stroke={INK} strokeWidth={h * 0.0055} /><rect x={-bw / 2 + fs * 0.3} y={-bh / 2 + fs * 0.32} width={fs * 0.16} height={bh - fs * 0.64} rx={fs * 0.08} fill={col} />
      <text x={fs * 0.14} y={o.sub ? -fs * 0.06 : fs * 0.36} textAnchor="middle" fill={INK} style={{ font: `900 ${fs}px ${FONT}` }}>{o.text}</text>{o.sub ? <text x={fs * 0.14} y={fs * 0.78} textAnchor="middle" fill={INK} opacity={0.75} style={{ font: `800 ${fs * 0.58}px ${FONT}` }}>{o.sub}</text> : null}</g></> : null}</svg>; };
registerHud("measure", Measure);
