// Reusable flat 2D cross-section cutaway (HUD kind "cutaway"). Pure data in, one or two hand-inked panels out: an object cut
// open on a slab of floor, a lens on the contact patch that shows the microscopic bumps, dotted force arrows in fixed lanes.
// Use it as a full-frame beat ({ set: "insert", hud: [cut] }: no WebGL at all) or let it grow out of a 3D shot (from + t0).
//
//   { kind: "cutaway", title: "SAME FLOOR, DIFFERENT GRIP", t0: 0, from: [0.5, 0.8],
//     sides: [{ body: "sneaker", pct: 10, name: "YOUR SNEAKER", speed: 1, arrows: [{ lane: "top", dir: 1, len: 1, label: "GLIDE" }] },
//             { body: "pack", pct: 100, name: "DROPPED BACKPACK", ... }] }
//
// Layout guarantees: every arrow lane has its own height and its own label row (LANES), so stacked arrows can never touch.
import React from "react";
import { registerHud, HudProps } from "./registry";
import { INK } from "./palette";
import { PACK } from "./parts/school";
import { clamp01, easeInOutCubic, easeOutBack, easeOutCubic, hash, lerp } from "./motion";

export type CutArrow = { lane: "top" | "mid" | "floor"; dir: 1 | -1; len: number; label: string; col?: string; t?: number };
export type CutSide = {
  body: "sneaker" | "pack" | "tape"; pct: number; name: string; sub?: string;  // pct: 0..1000, sets teeth, contact points and colour
  col?: string; accent?: string; sole?: string;                                // sneaker colours (Marcus: his preset colours)
  flip?: boolean;                                                              // the object faces left
  speed?: number;                                                              // how fast the object glides over the floor (1 = brisk, 0 = stuck)
  stopAt?: number;                                                             // seconds: slides until then, then bites
  arrows?: CutArrow[]; field?: string; verdict?: string;
  film?: "soap";                                                               // a liquid layer under the sole: it floats, no contact points (Act 3)
  chipPad?: number;                                                            // px: insets the % chip from the panel corner (Act 3; default 0 = as before)
};
export type CutSpec = { kind: "cutaway"; title?: string; sides: CutSide[]; t0?: number; from?: [number, number] };

const FONT = "Inter, Arial, sans-serif", CREAM = "#FFFDF6", W = 860, H = 838, FLOOR = 372, LENS = { x: W / 2, y: 608, r: 186 };
/** arrow lanes (panel units): at least 118 apart, label always sits on its own row above the shaft */
export const LANES = { top: 96, mid: 214, floor: 332 } as const;
export const pctCol = (p: number) => (p <= 10 ? "#3FA9DC" : p <= 100 ? "#2FA58C" : p <= 300 ? "#E0A21E" : "#E8493B");
const FIELD = (p: number) => (p <= 10 ? "#CFEAF6" : p <= 100 ? "#D6EFDF" : p <= 300 ? "#FBE9B8" : "#F9D3C8");

// ---------- small ink helpers ----------
const wobble = (x: number, y: number, w: number, h: number, k: number, a = 4) => { const P: string[] = [], j = (i: number) => (hash(i * 3.7 + k * 11.1) - 0.5) * a, side = (x0: number, y0: number, x1: number, y1: number, s: number) => { for (let i = 0; i < 5; i++) { const u = i / 5; P.push(`${(lerp(x0, x1, u) + j(s + i)).toFixed(1)} ${(lerp(y0, y1, u) + j(s + i + 50)).toFixed(1)}`); } };
  side(x, y, x + w, y, 1); side(x + w, y, x + w, y + h, 11); side(x + w, y + h, x, y + h, 21); side(x, y + h, x, y, 31); return `M ${P.join(" L ")} Z`; };
const Label: React.FC<{ x: number; y: number; s: string; px: number; col?: string; anchor?: "start" | "middle" | "end"; o?: number }> = ({ x, y, s, px, col = INK, anchor = "middle", o = 1 }) =>
  <text x={x} y={y} textAnchor={anchor} fill={col} opacity={o} stroke={CREAM} strokeWidth={px * 0.2} paintOrder="stroke" strokeLinejoin="round" style={{ font: `900 ${px}px ${FONT}` }}>{s}</text>;
/** dotted arrow whose dots run toward the head; x0 = tail */
const Dots: React.FC<{ x0: number; y: number; dir: 1 | -1; len: number; col: string; t: number; label: string }> = ({ x0, y, dir, len, col, t, label }) => {
  const u = easeOutCubic(clamp01(t / 0.3)), L = len * u, n = Math.max(2, Math.round(len / 27)), e = x0 + dir * L, hs = 30; if (u <= 0) return null;
  return <g>{Array.from({ length: n }, (_, i) => { const q = (((i + t * 2.1) % n) / n) * len; return q > L - hs * 0.8 ? null : <circle key={i} cx={x0 + dir * q} cy={y} r={7.5} fill={col} stroke={INK} strokeWidth={3.4} />; })}
    <path d={`M ${e} ${y} l ${-dir * hs * 1.15} ${-hs * 0.72} l ${dir * hs * 0.34} ${hs * 0.72} l ${-dir * hs * 0.34} ${hs * 0.72} Z`} fill={col} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <Label x={x0 + (dir * len) / 2} y={y - 32} s={label} px={33} col={INK} o={u} /></g>; };

// ---------- the cut-open objects: drawn around x 0, soles on y 0 (up = negative) ----------
const hatch = (id: string, col: string, gap: number, w: number, deg = 45) => <pattern id={id} width={gap} height={gap} patternUnits="userSpaceOnUse" patternTransform={`rotate(${deg})`}><rect width={gap} height={gap} fill="none" /><line x1={0} y1={0} x2={0} y2={gap} stroke={col} strokeWidth={w} /></pattern>;
const teeth = (x0: number, x1: number, n: number, d: number) => { let s = `M ${x0} -14 L ${x0} 0`; const w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + i * w; s += ` L ${x + w * 0.62} 0 L ${x + w * 0.68} ${-d} L ${x + w * 0.94} ${-d} L ${x + w} 0`; } return s + ` L ${x1} -14 Z`; };
const Sneaker: React.FC<{ s: CutSide; uid: string }> = ({ s, uid }) => { const col = s.col ?? "#F4F2EC", ac = s.accent ?? "#2E8C86", so = s.sole ?? "#FFFFFF";
  const up = "M -150 -52 C -160 -120 -150 -176 -140 -214 L -26 -214 C -24 -176 -6 -150 34 -132 C 92 -112 152 -104 168 -52 Z", inn = "M -124 -66 C -132 -120 -126 -168 -120 -230 L -48 -230 C -46 -172 -20 -140 22 -116 C 74 -94 122 -92 138 -66 Z";
  return <g strokeLinejoin="round"><defs>{hatch(`fo${uid}`, "rgba(90,110,130,0.28)", 13, 4)}{hatch(`ru${uid}`, "rgba(40,50,70,0.5)", 10, 3.4, -45)}</defs>
    <path d="M -118 -214 L -122 -262 L -46 -262 L -50 -214 Z" fill="#F8F7F4" stroke={INK} strokeWidth={8} />
    <path d={up} fill={col} stroke={INK} strokeWidth={9} /><path d="M -140 -214 L -26 -214 L -22 -196 L -143 -196 Z" fill={ac} stroke={INK} strokeWidth={6} />
    <path d={inn} fill="#FFFFFF" stroke={INK} strokeWidth={6} /><path d="M -112 -78 C -120 -122 -114 -168 -110 -228 L -58 -228 C -56 -166 -30 -130 14 -106 C 58 -86 104 -86 122 -78 Z" fill="#F3E3D3" stroke={INK} strokeWidth={4} />
    <path d="M -158 -56 C -160 -34 -156 -16 -148 -14 L 164 -14 C 178 -20 180 -42 170 -56 Z" fill={so} stroke={INK} strokeWidth={8} /><path d="M -152 -52 C -154 -36 -152 -20 -146 -18 L 162 -18 C 172 -24 174 -40 166 -52 Z" fill={`url(#fo${uid})`} />
    <path d={teeth(-146, 160, s.pct > 10 ? 9 : 6, s.pct > 10 ? 9 : 4)} fill={s.pct > 100 || s.col === "#FF1F3D" ? "#FF1F3D" : "#9FB0BE"} stroke={INK} strokeWidth={6} /><path d={teeth(-146, 160, s.pct > 10 ? 9 : 6, s.pct > 10 ? 9 : 4)} fill={`url(#ru${uid})`} /></g>; };
const Pack: React.FC<{ uid: string }> = ({ uid }) => <g strokeLinejoin="round"><defs>{hatch(`ny${uid}`, "rgba(20,60,66,0.55)", 9, 3.2, -45)}</defs>
  <path d="M -30 -268 C -30 -306 30 -306 30 -268" fill="none" stroke={INK} strokeWidth={23} /><path d="M -30 -268 C -30 -306 30 -306 30 -268" fill="none" stroke={PACK.strap} strokeWidth={12} />
  <path d="M -60 -268 C -128 -262 -140 -214 -142 -170 C -152 -116 -148 -42 -128 -8 L 128 -8 C 150 -40 154 -114 142 -170 C 140 -214 128 -262 60 -268 Z" fill={PACK.col} stroke={INK} strokeWidth={9} />
  <path d="M -54 -246 C -104 -242 -116 -204 -118 -166 C -128 -112 -124 -50 -112 -30 L 112 -30 C 126 -50 130 -112 118 -166 C 116 -204 104 -242 54 -246 Z" fill="#17474A" stroke={INK} strokeWidth={5} />
  {([[-100, -72, 96, 40, "#C2563C", 0], [4, -72, 96, 40, "#B44C34", 0], [-94, -106, 188, 30, "#3F7FBF", 0], [-88, -140, 176, 30, "#E8B23E", 0], [-80, -174, 160, 30, "#8D6BB5", 0], [-62, -222, 96, 42, "#C2563C", -7]] as [number, number, number, number, string, number][]).map(([x, y, w, h, c, a], i) => <g key={i} transform={`rotate(${a} ${x + w / 2} ${y + h / 2})`}><rect x={x} y={y} width={w} height={h} rx={5} fill={c} stroke={INK} strokeWidth={5} />
    {h < 34 ? <rect x={x + 10} y={y + 7} width={w - 16} height={h - 14} fill="#FFF6DF" /> : [0.25, 0.5, 0.75].map((q) => <circle key={q} cx={x + w * q} cy={y + h / 2} r={5} fill="rgba(60,20,16,0.55)" />)}</g>)}
  <path d="M -128 -30 L 128 -30 L 122 0 L -122 0 Z" fill={PACK.shade} stroke={INK} strokeWidth={7} /><path d="M -128 -30 L 128 -30 L 122 0 L -122 0 Z" fill={`url(#ny${uid})`} /></g>;
const Tape: React.FC<{ uid: string }> = ({ uid }) => <g strokeLinejoin="round"><defs>{hatch(`me${uid}`, "rgba(60,70,90,0.6)", 12, 3, 0)}</defs>
  <path d="M -190 -14 L 60 -14 C 120 -14 150 -70 196 -128 L 214 -112 C 172 -52 136 0 62 0 L -190 0 Z" fill="#F2D9A0" stroke={INK} strokeWidth={6} /><path d="M -190 -40 L 56 -40 C 110 -40 136 -92 176 -144 L 196 -128 C 150 -70 120 -14 60 -14 L -190 -14 Z" fill="#EDF0F4" stroke={INK} strokeWidth={6} /><path d="M -186 -36 L 56 -36 L 58 -18 L -186 -18 Z" fill={`url(#me${uid})`} />
  <path d="M -190 -66 L 52 -66 C 100 -66 122 -112 156 -160 L 176 -144 C 136 -92 110 -40 56 -40 L -190 -40 Z" fill="#B9C1CC" stroke={INK} strokeWidth={7} /><path d="M -170 -57 L 40 -57" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" /></g>;
const BODY_W = { sneaker: 170, pack: 150, tape: 200 };

// ---------- microscopic view ----------
/** tile surface in the lens (world x in lens px): rounded bumps, always the same floor */
const bump = (x: number) => 26 * Math.abs(Math.sin(x * 0.041)) + 9 * Math.sin(x * 0.093 + 1.3) + 5 * Math.sin(x * 0.171);
const curve = (f: (x: number) => number, x0: number, x1: number, n = 74) => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(x0, x1, i / n); return `${x.toFixed(1)} ${f(x).toFixed(1)}`; }).join(" L ");
const Lens: React.FC<{ s: CutSide; uid: string; dx: number; t: number }> = ({ s, uid, dx, t }) => { const { r } = LENS, soap = s.film === "soap", grip = !soap && s.pct > 10, top = (x: number) => 46 - bump(x); // y down; floor top near +46
  // grippy rubber drapes into the bumps; a 10 % sole stays stiff and skims over the peaks on a thin film
  const under = grip ? (x: number) => top(x) - 3 : soap ? (x: number) => -22 + 3 * Math.sin((x - dx) * 0.03) : (x: number) => 4 + 4 * Math.sin((x - dx) * 0.034), mat = s.body === "pack" ? PACK.shade : s.body === "tape" ? "#F2D9A0" : s.col === "#FF1F3D" ? "#FF1F3D" : "#9FB0BE";
  const hits: number[] = []; for (let x = -r + 26; x < r - 26 && !soap; x += 3) { if (grip ? Math.abs(Math.sin(x * 0.041)) > 0.985 || Math.abs(Math.sin(x * 0.041)) < 0.05 : top(x) < 14 && top(x) <= top(x - 3) && top(x) <= top(x + 3)) if (!hits.length || x - hits[hits.length - 1] > 24) hits.push(x); }
  return <g><defs><clipPath id={`lc${uid}`}><circle r={r - 6} /></clipPath>{hatch(`fl${uid}`, "rgba(120,96,70,0.32)", 20, 5)}{hatch(`so${uid}`, "rgba(20,30,50,0.34)", 17, 5, -45)}</defs>
    <circle r={r} fill={CREAM} /><g clipPath={`url(#lc${uid})`}><rect x={-r} y={-r} width={2 * r} height={2 * r} fill={grip ? "#EAF7EF" : soap ? "#FDEAF2" : "#E3F4FB"} />
      <g><path d={`M ${-r} ${-r} L ${curve(under, -r, r)} L ${r} ${-r} Z`} fill={mat} stroke={INK} strokeWidth={6} /><g transform={`translate(${dx % 24},0)`}><path d={`M ${-r - 30} ${-r} L ${curve((x) => under(x + (dx % 24)) - 4, -r - 30, r + 30)} L ${r + 30} ${-r} Z`} fill={`url(#so${uid})`} /></g></g>
      {grip ? null : <path d={`M ${-r} ${under(-r)} L ${curve(under, -r, r)} L ${curve(top, r, -r)} Z`} fill={soap ? "#F48FB8" : "#7FD0F0"} opacity={soap ? 0.82 : 0.5} />}
      {soap ? [0, 1, 2, 3, 4].map((i) => { const x = ((i * 83 - dx * 0.6) % (2 * r)) - r * 0.2 * (i % 2); return <circle key={i} cx={((x % (2 * r)) + 2 * r) % (2 * r) - r} cy={-2 + 6 * (i % 3)} r={6 + 3 * (i % 2)} fill="none" stroke="#FFFFFF" strokeWidth={4} opacity={0.9} />; }) : null}
      <path d={`M ${-r} ${r} L ${curve(top, -r, r)} L ${r} ${r} Z`} fill="#E9DCC2" stroke={INK} strokeWidth={6} /><path d={`M ${-r} ${r} L ${curve((x) => top(x) + 5, -r, r)} L ${r} ${r} Z`} fill={`url(#fl${uid})`} />
      {hits.map((x, i) => <circle key={i} cx={x} cy={top(x) - 2} r={(grip ? 15 : 9) + 2 * Math.sin(t * 6 + i)} fill="none" stroke={pctCol(s.pct)} strokeWidth={grip ? 7 : 5} />)}
      {grip ? null : [0, 1, 2].map((i) => { const x = ((i * 130 + t * 210) % (2 * r + 80)) - r - 40; return <path key={i} d={`M ${x} ${-40 - i * 34} h 74`} stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" opacity={0.85} />; })}
      <Label x={0} y={112} s={grip ? "BUMPS LOCK IN" : soap ? "FLOATS ON SOAP" : "SKIMS PEAKS"} px={28} /></g>
    <circle r={r} fill="none" stroke={INK} strokeWidth={22} /><circle r={r} fill="none" stroke={pctCol(s.pct)} strokeWidth={10} /></g>; };

const Panel: React.FC<{ s: CutSide; t: number; uid: string; pill?: number }> = ({ s, t, uid, pill }) => { const pn = Math.max(pill ?? 0, s.name.length); // paired panels share one name-pill width
  const k = Math.floor(t * 7) % 5, stop = s.stopAt ?? -1, sp = s.speed ?? (s.pct <= 10 ? 1 : 0), slid = stop >= 0 ? Math.min(t, stop) : t, travel = 150 * sp * slid, moving = sp > 0 && (stop < 0 || t < stop), d = s.arrows?.[0]?.dir ?? 1;
  const jolt = stop >= 0 && t > stop ? Math.exp(-(t - stop) * 9) * 9 * Math.sin((t - stop) * 60) : 0, lean = moving ? -d * 2.2 + Math.sin(t * 5) * 0.7 : 0, bob = moving ? Math.sin(t * 9) * 2 : 0;
  const col = pctCol(s.pct), pop = easeOutBack(clamp01((t - 0.08) / 0.28)), lens = easeOutBack(clamp01((t - 0.22) / 0.34), 1.2), cx = W / 2, bw = BODY_W[s.body];
  const chip = `${s.pct}%`, cw = 64 + chip.length * 40, floorX = ((-d * travel) % 220) - 220;
  return <g><defs><clipPath id={`pc${uid}`}><path d={wobble(8, 8, W - 16, H - 16, k)} /></clipPath>{hatch(`gr${uid}`, "rgba(120,96,70,0.34)", 26, 6)}</defs>
    <path d={wobble(8, 8, W - 16, H - 16, k)} fill={s.field ?? FIELD(s.pct)} />
    <g clipPath={`url(#pc${uid})`}>
      {/* floor slab: tiles slide past under the object, so the object stays in the middle of the panel */}
      <rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill="#E9DCC2" /><rect x={0} y={FLOOR} width={W} height={H - FLOOR} fill={`url(#gr${uid})`} />
      {Array.from({ length: 7 }, (_, i) => <rect key={i} x={floorX + i * 220 + 4} y={FLOOR} width={212} height={46} rx={6} fill={i % 2 ? "#F7F1E2" : "#BBD8D0"} stroke={INK} strokeWidth={5} />)}
      <line x1={0} x2={W} y1={FLOOR} y2={FLOOR} stroke={INK} strokeWidth={8} />
      {s.film === "soap" ? <g><rect x={-20} y={FLOOR - 16} width={W + 40} height={20} rx={9} fill="#F48FB8" stroke={INK} strokeWidth={5} /><path d={`M ${floorX % 160} ${FLOOR - 10} h 60 M ${(floorX % 160) + 260} ${FLOOR - 10} h 90 M ${(floorX % 160) + 560} ${FLOOR - 10} h 70`} stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.9} /></g> : null}
      <ellipse cx={cx} cy={FLOOR + 5} rx={bw * 1.06} ry={9} fill="rgba(30,22,60,0.5)" />
      {moving ? [0, 1, 2, 3].map((i) => { const y = FLOOR - 140 - i * 42, L = 90 + 50 * hash(i * 3 + Math.floor(t * 12)); return <path key={i} d={`M ${cx - d * (bw + 26)} ${y} h ${-d * L}`} stroke="#FFFFFF" strokeWidth={9 - i} strokeLinecap="round" opacity={0.9} />; }) : null}
      <g transform={`translate(${cx + jolt},${FLOOR - 2 - (s.film === "soap" ? 14 : 0) + bob}) rotate(${lean}) scale(${s.flip ? -1 : 1},1)`}>{s.body === "sneaker" ? <Sneaker s={s} uid={uid} /> : s.body === "pack" ? <Pack uid={uid} /> : <Tape uid={uid} />}</g>
      {(s.arrows ?? []).map((a, i) => <Dots key={i} x0={cx + a.dir * (bw + 34)} y={LANES[a.lane]} dir={a.dir} len={Math.max(70, 176 * a.len)} col={a.col ?? (a.lane === "floor" ? "#E8604C" : "#3E9CD8")} t={t - (a.t ?? 0.35 + i * 0.18)} label={a.label} />)}
      {/* leader cone from the contact patch into the lens */}
      <g opacity={clamp01((t - 0.2) / 0.2)}><path d={`M ${cx - 26} ${FLOOR + 4} L ${LENS.x - LENS.r * 0.86} ${LENS.y - 78} L ${LENS.x + LENS.r * 0.86} ${LENS.y - 78} L ${cx + 26} ${FLOOR + 4} Z`} fill={CREAM} opacity={0.8} />
        <circle cx={cx} cy={FLOOR} r={26} fill="none" stroke={INK} strokeWidth={14} /><circle cx={cx} cy={FLOOR} r={26} fill="none" stroke={col} strokeWidth={7} /></g>
      <g transform={`translate(${LENS.x},${LENS.y}) scale(${Math.max(0.001, lens)})`}><Lens s={s} uid={uid} dx={d * travel * 1.6} t={t} /></g>
    </g>
    <path d={wobble(8, 8, W - 16, H - 16, k)} fill="none" stroke={INK} strokeWidth={13} strokeLinejoin="round" />
    <g transform={`translate(${s.arrows?.some((a) => a.lane === "top" && a.dir < 0) ? W - 26 - (s.chipPad ?? 0) - cw / 2 : 26 + (s.chipPad ?? 0) + cw / 2},${54 + 0.7 * (s.chipPad ?? 0)}) rotate(-3) scale(${pop})`}><rect x={-cw / 2} y={-46} width={cw} height={92} rx={30} fill={col} stroke={INK} strokeWidth={8} /><text y={25} textAnchor="middle" fill="#FFFFFF" stroke={INK} strokeWidth={9} paintOrder="stroke" style={{ font: `900 68px ${FONT}` }}>{chip}</text></g>
    <g transform={`translate(${W / 2},${H - 8}) scale(${pop})`}><rect x={-(pn * 13.4 + 34)} y={-33} width={pn * 26.8 + 68} height={66} rx={18} fill={CREAM} stroke={INK} strokeWidth={8} /><text y={14} textAnchor="middle" fill={INK} style={{ font: `900 40px ${FONT}` }}>{s.name}</text></g>
  </g>;
};

/** o: CutSpec. t0 = when it starts (negative = already open at the cut), from = screen point it grows out of (0..1) */
export const Cutaway: React.FC<HudProps> = ({ o, t: tt, w, h }) => {
  const t = tt - (o.t0 ?? 0); if (t < 0) return null; const sides = o.sides as CutSide[], n = sides.length, op = easeInOutCubic(clamp01(t / 0.3)), [fx, fy] = (o.from as [number, number]) ?? [0.5, 0.6];
  const gap = w * 0.022, sc = Math.min((w * 0.93 - gap * (n - 1)) / n / W, (h * (o.title ? 0.79 : 0.89)) / H), tw = n * W * sc + gap * (n - 1), y0 = o.title ? h * 0.152 : h * 0.045, push = 1 + 0.012 * Math.min(6, t), R = Math.hypot(w, h) * op;
  return <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}><defs><clipPath id="cutopen"><circle cx={lerp(fx * w, w / 2, op)} cy={lerp(fy * h, h / 2, op)} r={R} /></clipPath>
      <pattern id="cutdots" width={w / 30} height={w / 30} patternUnits="userSpaceOnUse"><circle cx={w / 60} cy={w / 60} r={w * 0.0016} fill="rgba(255,255,255,0.16)" /></pattern></defs>
    <g clipPath="url(#cutopen)"><rect width={w} height={h} fill="#2C3A66" /><rect width={w} height={h} fill="url(#cutdots)" />
      <g transform={`translate(${w / 2},${h / 2}) scale(${push}) translate(${-w / 2},${-h / 2})`}>
        {o.title ? <text x={w / 2} y={h * 0.102} textAnchor="middle" fill={CREAM} stroke={INK} strokeWidth={h * 0.012} paintOrder="stroke" style={{ font: `900 ${h * 0.062}px ${FONT}`, letterSpacing: h * 0.001 }}>{o.title}</text> : null}
        {sides.map((s, i) => <g key={i} transform={`translate(${(w - tw) / 2 + i * (W * sc + gap)},${y0}) scale(${sc})`}><Panel s={s} t={t - i * 0.08} uid={`c${i}`} pill={o.matchPills === false ? 0 : Math.max(...sides.map((q) => q.name.length))} /></g>)}</g></g>
    {op < 1 ? <circle cx={lerp(fx * w, w / 2, op)} cy={lerp(fy * h, h / 2, op)} r={R} fill="none" stroke={INK} strokeWidth={h * 0.012} /> : null}</svg>;
};
registerHud("cutaway", Cutaway as React.FC<HudProps>);

// ---------- ready-made sides (same design in every act) ----------
export const CUT_SIDE = {
  youShoe: (o: Partial<CutSide> = {}): CutSide => ({ body: "sneaker", pct: 10, name: "YOUR SNEAKER", speed: 1, arrows: [{ lane: "top", dir: 1, len: 1, label: "GLIDE" }, { lane: "floor", dir: -1, len: 0.34, label: "GRIP" }], ...o }),
  pack: (o: Partial<CutSide> = {}): CutSide => ({ body: "pack", pct: 100, name: "DROPPED BACKPACK", speed: 1, stopAt: 0.45, arrows: [{ lane: "top", dir: 1, len: 1, label: "PUSH" }, { lane: "floor", dir: -1, len: 1, label: "GRIP" }], ...o }),
  tape: (o: Partial<CutSide> = {}): CutSide => ({ body: "tape", pct: 100, name: "DUCT TAPE", speed: 1, stopAt: 0.45, arrows: [{ lane: "top", dir: 1, len: 1, label: "PULL" }, { lane: "floor", dir: -1, len: 1, label: "GRIP" }], ...o }),
  soapShoe: (o: Partial<CutSide> = {}): CutSide => ({ body: "sneaker", pct: 0, name: "WAX + BUBBLE MIX", film: "soap", speed: 1.5, arrows: [{ lane: "top", dir: 1, len: 1, label: "GLIDE" }], ...o }),
  marcusShoe: (o: Partial<CutSide> = {}): CutSide => ({ body: "sneaker", pct: 100, name: "MARCUS'S SNEAKER", col: "#FF1F3D", accent: "#FFD9DF", sole: "#FFFFFF", speed: 0, arrows: [{ lane: "top", dir: 1, len: 1, label: "PUSH" }, { lane: "floor", dir: -1, len: 1, label: "GRIP" }], ...o }),
};
