// Reusable episode overlays (registry.ts): "dial" (floating 0-1000 % friction dial), "card" (frame-in-frame cutaway window),
// "rewind" (tape rewind), "streaks" (speed), "tether" (nylon strap from a fist to a prop), "sparks", "burst" (shout / impact
// strokes). HTML/SVG only, deterministic, no filters.
import type { V3 } from "./runtime";
import React from "react";
import { AbsoluteFill } from "remotion";
import { registerHud, HudProps } from "./registry";
import { INK, SKIN } from "./palette";
import { pathAt } from "./performance";
import { clamp01, easeInOutCubic, easeOutBack, easeOutCubic, hash, lerp } from "./motion";
import { PACK } from "./parts/school";

const FONT = "Inter, Arial, sans-serif", MONO = "Consolas, 'DejaVu Sans Mono', monospace", CY = "#6FE3D8", CREAM = "#FBF4E6", NAVY = "#15203F", GO = "#7CFF9B";
const Svg: React.FC<{ w: number; h: number; o?: number; children: React.ReactNode }> = ({ w, h, o = 1, children }) => <svg width={w} height={h} style={{ position: "absolute", inset: 0, opacity: o }}>{children}</svg>;
export const DIAL_TICKS = [0, 10, 100, 300, 1000];                     // evenly spaced on the arc so 10 % stays readable
export const dialPos = (v: number) => { for (let i = 0; i < 4; i++) if (v <= DIAL_TICKS[i + 1]) return (i + (v - DIAL_TICKS[i]) / (DIAL_TICKS[i + 1] - DIAL_TICKS[i])) / 4; return 1; };
const dialVal = (u: number) => { const i = Math.min(3, Math.floor(u * 4)), r = u * 4 - i; return DIAL_TICKS[i] + r * (DIAL_TICKS[i + 1] - DIAL_TICKS[i]); };
const A0 = -215, SW = 250, rad = (d: number) => (d * Math.PI) / 180, pol = (r: number, u: number) => { const a = rad(A0 + SW * u); return [r * Math.cos(a), r * Math.sin(a)] as const; };
const arc = (r: number, u0: number, u1: number) => { const [x0, y0] = pol(r, u0), [x1, y1] = pol(r, u1); return `M ${x0} ${y0} A ${r} ${r} 0 ${SW * (u1 - u0) > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
const ZONES = [["#5CC8F2", 0, 0.25], ["#6FE3D8", 0.25, 0.5], ["#F4C531", 0.5, 0.75], ["#F0594A", 0.75, 1]] as const;

/** o: at (world point) | x, y (0..1 of the screen); size (metres | fraction of h); keys [{t,v,tr}]; lines [{t,s,blink,hot}]; lock (t); in (t) */
const Dial: React.FC<HudProps> = ({ o, t, w, h, proj, metre }) => {
  const c = o.at ? proj(o.at) : { x: o.x * w, y: o.y * h }, R: number = o.at ? metre(o.at) * o.size : h * o.size, s = o.in !== undefined ? easeOutBack(clamp01((t - o.in) / 0.35)) : 1; if (s <= 0) return null;
  const ks: { t: number; v: number; tr?: number }[] = o.keys ?? [{ t: 0, v: 100 }]; let u = dialPos(ks[0].v);
  for (let i = 1; i < ks.length; i++) if (t >= ks[i].t) { const q = clamp01((t - ks[i].t) / (ks[i].tr ?? 0.4)); u = lerp(dialPos(ks[i - 1].v), dialPos(ks[i].v), easeInOutCubic(q)) + (q < 1 ? 0.03 * Math.sin(q * Math.PI * 3) * (1 - q) * q * 2 : 0); }
  u = clamp01(u); const v = dialVal(u), shown = v < 12 ? Math.round(v) : Math.round(v / 10) * 10;
  const locked = o.lock !== undefined && t >= o.lock, lk = locked ? easeOutBack(clamp01((t - o.lock) / 0.22)) : 0, bob = o.at ? Math.sin(t * 2.1) * R * 0.035 : 0, ring = locked ? GO : CY;
  const [nx, ny] = pol(R * 0.72, u), sw = R * 0.03, lines = ((o.lines ?? []) as { t: number; s: string; blink?: boolean; hot?: boolean }[]).filter((l) => t >= l.t), fs = R * (o.lineK ?? 0.2);
  const shackle = `M ${-R * 0.1} ${-R * 0.02} V ${-R * 0.13} A ${R * 0.1} ${R * 0.1} 0 0 1 ${R * 0.1} ${-R * 0.13} V ${-R * 0.02}`;
  return <Svg w={w} h={h}>
    <defs><radialGradient id="dg"><stop offset="0.5" stopColor={ring} stopOpacity={0.55} /><stop offset="1" stopColor={ring} stopOpacity={0} /></radialGradient><radialGradient id="db" cx="50%" cy="38%"><stop offset="0" stopColor="#2F4774" /><stop offset="1" stopColor={NAVY} /></radialGradient></defs>
    <g transform={`translate(${c.x},${c.y + bob}) scale(${s})`}>
      <circle r={R * (1.42 + 0.05 * Math.sin(t * 4))} fill="url(#dg)" opacity={0.9} /><circle r={R} fill="url(#db)" fillOpacity={0.95} stroke={INK} strokeWidth={sw * 2.6} /><circle r={R * 0.985} fill="none" stroke={ring} strokeWidth={sw} />
      {ZONES.map(([col, a, b]) => <path key={col} d={arc(R * 0.8, a + 0.008, b - 0.008)} stroke={col} strokeWidth={R * 0.11} fill="none" opacity={u >= a - 0.002 && u <= b + 0.002 ? 1 : 0.5} />)}
      {DIAL_TICKS.map((k, i) => { const [x0, y0] = pol(R * 0.72, i / 4), [x1, y1] = pol(R * 0.89, i / 4), [tx, ty] = pol(R * 0.55, i / 4);
        return <g key={k}><line x1={x0} y1={y0} x2={x1} y2={y1} stroke={CREAM} strokeWidth={sw * 0.9} strokeLinecap="round" /></g>; void tx; void ty; })}
      <line x1={-nx * 0.14} y1={-ny * 0.14} x2={nx} y2={ny} stroke={INK} strokeWidth={sw * 3.2} strokeLinecap="round" /><line x1={-nx * 0.14} y1={-ny * 0.14} x2={nx} y2={ny} stroke="#FF6B57" strokeWidth={sw * 1.7} strokeLinecap="round" />
      <circle r={R * 0.075} fill={CREAM} stroke={INK} strokeWidth={sw * 1.1} />{DIAL_TICKS.map((k, i) => { const [tx, ty] = pol(R * 0.56, i / 4); return <text key={k} x={tx} y={ty + R * 0.045} textAnchor="middle" fill={CREAM} stroke={NAVY} strokeWidth={R * 0.05} paintOrder="stroke" style={{ font: `800 ${R * 0.13}px ${FONT}` }}>{k}</text>; })}
      <text y={R * 0.76} textAnchor="middle" fill={locked ? GO : "#FFFFFF"} style={{ font: `900 ${R * 0.33}px ${FONT}` }}>{shown}%</text>
      {locked ? <g transform={`translate(0,${-R}) scale(${lk})`}><path d={shackle} fill="none" stroke={INK} strokeWidth={sw * 3.4} /><path d={shackle} fill="none" stroke={GO} strokeWidth={sw * 1.6} />
        <rect x={-R * 0.17} y={-R * 0.05} width={R * 0.34} height={R * 0.26} rx={R * 0.05} fill={GO} stroke={INK} strokeWidth={sw * 1.2} /><circle cy={R * 0.07} r={R * 0.035} fill={INK} /></g> : null}
      {lines.map((l, i) => { const a = t - l.t, e = easeOutCubic(clamp01(a / 0.16)), on = !l.blink || a > 1.2 || Math.floor(a / 0.15) % 2 === 0, bw = fs * (l.s.length * 0.68 + 1.4);
        return <g key={i} transform={`translate(0,${R * 1.13 + fs * 1.5 * i + (1 - e) * fs * 0.4})`} opacity={e * (on ? 1 : 0.25)}><rect x={-bw / 2} y={-fs * 0.1} width={bw} height={fs * 1.36} rx={fs * 0.3} fill={l.hot ? "#F0594A" : NAVY} fillOpacity={0.94} stroke={l.hot ? INK : ring} strokeWidth={sw * 0.8} />
          <text y={fs * 0.93} textAnchor="middle" fill={l.hot ? "#FFF6E0" : ring} style={{ font: `800 ${fs}px ${FONT}`, letterSpacing: fs * 0.03 }}>{l.s}</text></g>; })}
    </g></Svg>;
};

/** frame-in-frame cutaway: the 3D shot plays in a rounded window on a flat coloured page with a big % chip.  o: v, bg */
const Card: React.FC<HudProps> = ({ o, t, w, h }) => {
  const e = easeOutBack(clamp01(t / 0.2), 1.1), iw = w * 0.8 * lerp(0.72, 1, e), ih = h * 0.76 * lerp(0.72, 1, e), x = (w - iw) / 2, y = h * 0.565 - ih / 2, r = h * 0.045, sw = h * 0.009, fs = h * 0.105;
  const chip = `${o.v}%`, cw = fs * ((chip.length - 1) * 0.66 + 1.02 + 2.0), [nx, ny] = pol(fs * 0.32, dialPos(o.v)), pop = easeOutBack(clamp01((t - 0.05) / 0.25)), x1 = x + iw, y1 = y + ih;
  const hole = `M0 0H${w}V${h}H0Z M${x + r} ${y}H${x1 - r}Q${x1} ${y} ${x1} ${y + r}V${y1 - r}Q${x1} ${y1} ${x1 - r} ${y1}H${x + r}Q${x} ${y1} ${x} ${y1 - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
  const ring = (d: number, col: string, k: number) => <rect x={x - d} y={y - d} width={iw + 2 * d} height={ih + 2 * d} rx={r + d} fill="none" stroke={col} strokeWidth={sw * k} />;
  return <Svg w={w} h={h}><path d={hole} fillRule="evenodd" fill={o.bg} />
    <g opacity={0.16} fill="#FFFFFF">{Array.from({ length: 34 }, (_, i) => <circle key={i} cx={(i % 17) * w * 0.0625} cy={i < 17 ? h * 0.05 : h * 0.973} r={h * 0.009} />)}</g>
    {ring(0, CREAM, 2.6)}{ring(sw * 1.3, INK, 1)}{ring(-sw * 1.3, INK, 1)}
    <g transform={`translate(${w / 2},${h * 0.105}) rotate(-2) scale(${pop})`}><rect x={-cw / 2} y={-fs * 0.72} width={cw} height={fs * 1.44} rx={fs * 0.72} fill={CREAM} stroke={INK} strokeWidth={sw * 1.2} />
      <g transform={`translate(${-cw / 2 + fs * 0.78},${fs * 0.08})`}><circle r={fs * 0.52} fill={NAVY} stroke={INK} strokeWidth={sw * 0.7} />{ZONES.map(([col, a, b]) => <path key={col} d={arc(fs * 0.37, a, b)} stroke={col} strokeWidth={fs * 0.12} fill="none" />)}
        <line x1={0} y1={0} x2={nx} y2={ny} stroke="#FFFFFF" strokeWidth={fs * 0.07} strokeLinecap="round" /></g>
      <text x={-cw / 2 + fs * 1.5} y={fs * 0.37} fill={INK} style={{ font: `900 ${fs}px ${FONT}` }}>{chip}</text></g></Svg>;
};

/** o: from / to (seconds of the day, spins back), dur */
const Rewind: React.FC<HudProps> = ({ o, t0, w, h }) => {
  const k = Math.floor(t0 * 30), fs = h * 0.062, sec = Math.max(0, Math.round(lerp(o.from ?? 50400, o.to ?? 25200, clamp01(t0 / (o.dur ?? 1.8))))), p = (n: number) => String(Math.floor(n)).padStart(2, "0"), font = `900 ${fs * 1.1}px ${MONO}`;
  return <><AbsoluteFill style={{ background: "#808080", mixBlendMode: "saturation", opacity: 0.35 }} /><AbsoluteFill style={{ background: "#2A3E8C", opacity: 0.16 }} />
    <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) 2px, rgba(0,0,0,0) 2px, rgba(0,0,0,0) 5px)" }} />
    <Svg w={w} h={h}>{Array.from({ length: 6 }, (_, i) => { const y = ((hash(i * 7.7) + t0 * (1.3 + 0.4 * (i % 3))) % 1) * h, hh = h * (0.012 + 0.04 * hash(k * 1.3 + i));
      return <g key={i}><rect y={y} width={w} height={hh} fill="#FFFFFF" opacity={0.34} /><rect x={-20 + 40 * hash(k + i)} y={y + hh * 0.5} width={w} height={hh * 0.6} fill="#FF3B6B" opacity={0.26} /><rect y={y - hh * 0.45} width={w} height={hh * 0.45} fill="#29E1FF" opacity={0.24} />
        {[0, 1, 2, 3, 4].map((j) => <rect key={j} x={hash(k * 3 + i * 5 + j) * w} y={y + hash(j + k) * hh} width={w * 0.05 * hash(j * 3 + k)} height={h * 0.005} fill="#FFFFFF" opacity={0.9} />)}</g>; })}
      <g transform={`translate(${w * 0.055},${h * 0.115})`} fill="#FFFFFF" stroke={INK} strokeWidth={fs * 0.14} paintOrder="stroke"><path d={`M ${fs} ${-fs * 0.5} L 0 0 L ${fs} ${fs * 0.5} Z`} /><path d={`M ${fs * 1.95} ${-fs * 0.5} L ${fs * 0.95} 0 L ${fs * 1.95} ${fs * 0.5} Z`} /><text x={fs * 2.4} y={fs * 0.38} style={{ font }}>REW</text></g>
      <text x={w * 0.945} y={h * 0.93} textAnchor="end" fill="#FFFFFF" stroke={INK} strokeWidth={fs * 0.14} paintOrder="stroke" style={{ font }}>{`${p(sec / 3600)}:${p((sec / 60) % 60)}:${p(sec % 60)}`}</text></Svg></>;
};

// tapered stroke: thick head at (x0, y0), needle tail at (x1, y1)
const needle = (x0: number, y0: number, x1: number, y1: number, hw: number) => { const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = (-dy / d) * hw, ny = (dx / d) * hw, k = Math.min(0.16, (3 * hw) / d); return `M ${x0} ${y0} Q ${x0 + nx * 1.4} ${y0 + ny * 1.4} ${x0 + dx * k + nx} ${y0 + dy * k + ny} L ${x1} ${y1} L ${x0 + dx * k - nx} ${y0 + dy * k - ny} Q ${x0 - nx * 1.4} ${y0 - ny * 1.4} ${x0} ${y0} Z`; };
const blade = (x0: number, y0: number, x1: number, y1: number, hw: number) => { const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = (-dy / d) * hw * 2, ny = (dx / d) * hw * 2, mx = x0 + dx * 0.24, my = y0 + dy * 0.24; return `M ${x0} ${y0} Q ${mx + nx} ${my + ny} ${x1} ${y1} Q ${mx - nx} ${my - ny} ${x0} ${y0} Z`; }; // speed line: sharp at both ends
/** o: deg (slope), dir (travel, +1 = right), n, road (n of long blur smears on the ground, lower screen), trail (actor id: strokes behind the body) */
const Streaks: React.FC<HudProps> = ({ o, t, w, h, at, proj, metre }) => { const D = o.dir === -1 ? -1 : 1, a = o.trail ? at(o.trail) : undefined, A = a ? proj([a[0], a[1], a[2]]) : null, m = a ? metre(a) : 0, k = Math.floor(t * 15), you = at("you"), B = you ? proj([you[0], you[1], you[2]]) : null, bm = you ? metre(you) : 0; // lines never cross the hero
  const run = (i: number, v: number, span: number) => { const x = w * 1.3 - ((t * v + hash(i * 9.7) * 2) % 2) * w * 0.5 * span; return D < 0 ? w - x : x; };
  return <Svg w={w} h={h}>{o.soft ? <defs><linearGradient id="h25soft"><stop offset="0" stopColor="#FFF8EA" stopOpacity="0" /><stop offset="0.45" stopColor="#FFF8EA" stopOpacity="1" /><stop offset="1" stopColor="#FFF8EA" stopOpacity="0" /></linearGradient></defs> : null}<g transform={`rotate(${o.deg ?? 0} ${w / 2} ${h / 2})`}>
    {Array.from({ length: (o.road as number) ?? 0 }, (_, i) => { const u = hash(i * 4.3 + 2), y = h * (0.77 + 0.3 * u), L = w * (0.2 + 0.34 * hash(i * 2.7)), x = run(i + 40, 3 + 2.4 * u, 2.1); return <path key={"r" + i} d={blade(x, y, x + D * L, y, h * (0.002 + 0.0045 * u))} fill={i % 3 ? "#FFF3DC" : "#4B4668"} opacity={i % 3 ? 0.34 : 0.26} />; })}
    {Array.from({ length: (o.n as number) ?? 16 }, (_, i) => { const y = h * (-0.05 + 1.1 * hash(i * 3.1)); if (Math.abs(y / h - 0.5) < 0.2 && i % 3) return null; const L = w * (0.14 + 0.3 * hash(i * 1.7)), x = run(i, 2.4 + 1.8 * hash(i * 5.3), 1.8), lo = Math.min(x, x + D * L), hi = Math.max(x, x + D * L); if (B && lo < B.x + bm * 0.5 && hi > B.x - bm * 0.5 && y > B.y - bm * 1.7 && y < B.y) return null; return <path key={i} d={blade(x, y, x + D * L, y, h * (0.0014 + 0.0032 * hash(i)))} fill={o.soft ? "url(#h25soft)" : "#FFFFFF"} opacity={o.soft ? 0.1 + 0.12 * hash(i * 2.2) : 0.5 + 0.4 * hash(i * 2.2)} />; })}</g>
    {A && A.visible ? <g transform={`translate(${A.x},${A.y}) rotate(${o.deg ?? 0})`}>{[0.12, 0.36, 0.62, 0.86, 1.1, 1.34].map((y, i) => { const j = hash(i * 3.3 + k), x = -D * m * (0.34 + 0.12 * hash(i * 7.1) + 0.05 * j); return <path key={i} d={blade(x, -m * y, x - D * m * (0.6 + 0.8 * hash(i * 1.9 + k * 0.7)), -m * y, m * (0.009 + 0.009 * hash(i * 5.7)))} fill="#FFFFFF" stroke={INK} strokeOpacity={0.35} strokeWidth={m * 0.004} opacity={0.9} />; })}</g> : null}</Svg>; };

/** taut nylon strap from an actor's fist to a prop.  o: actor, which ("near" hand), to (world point), t0, t1, sag (m) */
const Tether: React.FC<HudProps> = ({ o, t, w, h, proj, metre, at, hand }) => {
  const a = hand?.(o.actor, o.which) ?? at(o.actor); if (!a || t < o.t0 || t > o.t1) return null;
  const A = proj(a), B = proj(o.to), s = metre(a), dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, nx = -uy, ny = ux, up = ny < 0 ? 1 : -1, sag = -up * ((o.sag ?? 0.03) * s + 0.005 * s * Math.sin(t * 60));
  const C1 = [A.x + dx * 0.3 + nx * sag * 1.25, A.y + dy * 0.3 + ny * sag * 1.25], C2 = [A.x + dx * 0.72 + nx * sag * 1.1, A.y + dy * 0.72 + ny * sag * 1.1], hx = A.x - ux * s * 0.02, hy = A.y - uy * s * 0.02;
  const path = `M ${hx} ${hy} C ${C1[0]} ${C1[1]} ${C2[0]} ${C2[1]} ${B.x} ${B.y}`, tail = `M ${hx} ${hy} q ${-ux * s * 0.05 - s * 0.012} ${s * 0.05} ${-ux * s * 0.03} ${s * 0.13}`, W = s * 0.052, deg = (Math.atan2(uy, ux) * 180) / Math.PI;
  return <Svg w={w} h={h}><g fill="none" strokeLinecap="butt" strokeLinejoin="round"><path d={tail} stroke={INK} strokeWidth={W * 0.8 + s * 0.016} strokeLinecap="round" /><path d={tail} stroke={PACK.shade} strokeWidth={W * 0.8} />
      <path d={path} stroke={INK} strokeWidth={W + s * 0.018} strokeLinecap="round" /><path d={path} stroke={PACK.strap} strokeWidth={W} /><path d={path} stroke="#54698A" strokeWidth={W * 0.62} /><path d={path} stroke={PACK.strap} strokeWidth={W * 0.4} /><path d={path} stroke="#C9D8EA" strokeWidth={W * 0.07} strokeDasharray={`${s * 0.016} ${s * 0.012}`} /></g>
    <g transform={`translate(${B.x},${B.y}) rotate(${deg})`} stroke={INK} strokeWidth={s * 0.008}><rect x={-s * 0.075} y={-W * 0.72} width={s * 0.1} height={W * 1.44} rx={s * 0.01} fill={PACK.strap} /><path d={`M ${-s * 0.06} ${-W * 0.45} L ${s * 0.01} ${W * 0.45} M ${-s * 0.06} ${W * 0.45} L ${s * 0.01} ${-W * 0.45}`} stroke={PACK.trim} strokeWidth={s * 0.006} /></g>
    <g transform={`translate(${A.x},${A.y}) rotate(${deg})`} strokeLinecap="round">{[-1.5, -0.5, 0.5, 1.5].map((i) => { const x = i * s * 0.021, l = s * (Math.abs(i) > 1 ? 0.024 : 0.03); return <g key={i}><line x1={x} x2={x + s * 0.004} y1={-l} y2={l} stroke={INK} strokeWidth={s * 0.034} /><line x1={x} x2={x + s * 0.004} y1={-l} y2={l} stroke={SKIN} strokeWidth={s * 0.021} /></g>; })}</g></Svg>;
};

/** o: at (world), t0, t1 (sustained shout) , n, a0..a1 (deg, counter-clockwise), s, r (inner radius, x s), col */
const Burst: React.FC<HudProps> = ({ o, t, w, h, proj, metre }) => {
  if (t < o.t0 || t > (o.t1 ?? o.t0 + 0.5)) return null;
  const c = proj(o.at), s = metre(o.at) * (o.s ?? 1), u = clamp01((t - o.t0) / 0.18), pulse = o.t1 ? 1 + 0.12 * Math.sin(t * 30) : 1, n: number = o.n ?? 6, a0: number = o.a0 ?? 0, a1: number = o.a1 ?? 360, ri: number = o.r ?? 0.28;
  return <Svg w={w} h={h} o={o.t1 ? 1 : 1 - clamp01((t - o.t0 - 0.25) / 0.25)}>{Array.from({ length: n }, (_, i) => {
    const a = rad(lerp(a0, a1, n > 1 ? i / (a1 - a0 >= 360 ? n : n - 1) : 0)), r0 = s * ri * pulse * lerp(0.6, 1, u), r1 = r0 + s * (i % 2 ? 0.18 : 0.28) * u * pulse, co = Math.cos(a), si = -Math.sin(a);
    return <path key={i} d={needle(c.x + co * r1, c.y + si * r1, c.x + co * r0, c.y + si * r0, s * 0.03)} fill={o.col ?? "#FFE066"} stroke={INK} strokeWidth={s * 0.016} strokeLinejoin="round" />; })}</Svg>;
};

/** friction sparks sprayed backwards from a dragged base.  o: at | path (world), t0, t1, dir (spray side), n */
const Sparks: React.FC<HudProps> = ({ o, t, w, h, proj, metre }) => { if (t < o.t0 || t > o.t1) return null; const p = o.path ? pathAt(o.path, t) : o.at, c = proj(p), s = metre(p), D = o.dir ?? -1, n: number = o.n ?? 9;
  return <Svg w={w} h={h}>{Array.from({ length: n }, (_, i) => { const P = 0.16 + 0.14 * hash(i * 3.1), q = t / P + hash(i * 7.7), T = q % 1, k = Math.floor(q), a = rad(12 + 58 * hash(i * 2.3 + k * 1.7)), v = 0.24 + 0.4 * hash(i * 5.1 + k), r = s * v * T, g = s * 0.22 * T * T, x = c.x + D * Math.cos(a) * r, y = c.y - Math.sin(a) * r + g, L = s * 0.075 * (1 - 0.6 * T);
    return <path key={i} d={needle(x, y, x - D * Math.cos(a) * L, y + Math.sin(a) * L, s * 0.0085 * (1.2 - T))} fill={i % 3 ? "#FFD23F" : "#FFF7D0"} stroke="#D2571F" strokeWidth={s * 0.0035} />; })}
    {[0, 1, 2].map((i) => { const T = (t * 2.2 + i / 3) % 1, r = s * (0.025 + 0.06 * T); return <circle key={"p" + i} cx={c.x + D * s * (0.05 + 0.3 * T)} cy={c.y - s * (0.015 + 0.09 * T)} r={r} fill="#F6EFE2" opacity={0.6 * (1 - T)} />; })}</Svg>; };

/** sleeping Zs drifting up from a world point */
const Zzz: React.FC<HudProps> = ({ o, t, w, h, proj, metre }) => { if (o.t1 !== undefined && t > o.t1) return null; const c = proj(o.at), s = metre(o.at); return <Svg w={w} h={h}>{[0, 1, 2].map((i) => { const u = (t * 0.45 + i / 3) % 1, fs = s * (0.1 + 0.13 * u);
  return <text key={i} x={c.x + s * (0.05 + 0.3 * u + 0.04 * Math.sin(u * 9))} y={c.y - s * 0.55 * u} opacity={Math.min(1, u * 5, (1 - u) * 3)} fill="#FFFFFF" stroke={INK} strokeWidth={fs * 0.2} paintOrder="stroke" strokeLinejoin="round" transform={`rotate(${-10 + 14 * u} ${c.x} ${c.y})`} style={{ font: `900 ${fs}px ${FONT}` }}>Z</text>; })}</Svg>; };

/** quoted line: big readable bubble placed clear of the face, tail toward the speaker.  o: t0, t1, x, y (centre, 0..1), text ("\\n" = new line), to ([x, y] 0..1) */
const Bubble: React.FC<HudProps> = ({ o, t, w, h }) => { if (t < o.t0 || t > o.t1) return null; const L = String(o.text).split("\n"), fs = h * (o.size ?? 0.056), bw = Math.max(...L.map((l) => l.length)) * fs * 0.57 + fs * 1.5, bh = L.length * fs * 1.22 + fs * 0.85, e = easeOutBack(clamp01((t - o.t0) / 0.2)), cx = o.x * w, cy = o.y * h, sw = h * 0.0065;
  const dx = o.to[0] * w - cx, dy = o.to[1] * h - cy, L0 = Math.hypot(dx, dy) || 1, k = Math.min(1, (Math.min(bw / 2 / Math.abs(dx / L0 || 1e-6), bh / 2 / Math.abs(dy / L0 || 1e-6)) + fs * 0.95) / L0), tx = dx * k, ty = dy * k, px = (-dy / L0) * fs * 0.42, py = (dx / L0) * fs * 0.42, bx = dx * k * 0.55, by = dy * k * 0.55, tail = `M ${bx + px} ${by + py} L ${tx} ${ty} L ${bx - px} ${by - py} Z`, r = fs * 0.62;
  return <Svg w={w} h={h}><g transform={`translate(${cx},${cy}) scale(${e})`}><g stroke={INK} strokeWidth={sw * 2} strokeLinejoin="round" fill="#FFFDF6"><path d={tail} /><rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={r} /></g><path d={tail} fill="#FFFDF6" /><rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={r} fill="#FFFDF6" />
    {L.map((l, i) => <text key={i} y={-bh / 2 + fs * (1.3 + 1.22 * i)} textAnchor="middle" fill={INK} style={{ font: `800 ${fs}px ${FONT}` }}>{l}</text>)}</g></Svg>; };

/** readable label card with a dotted leader line to a prop.  o: t0, t1, x, y (centre, 0..1), text, sub, at (world point | actor id), col, icon-free by design */
// `on: [actor, "pack" | "shoe_near" | "shoe_far"]` pins the pointer to the live prop; `at` is for things that never move
const Callout: React.FC<HudProps> = ({ o, t, w, h, proj, at, part }) => { const a: V3 | undefined = o.on ? part?.(o.on[0], o.on[1]) : typeof o.at === "string" ? at(o.at) : o.at; if (!a || t < o.t0 || t > o.t1) return null; const p = proj(a), fs = h * (o.size ?? 0.042), col = o.col ?? "#E8604C", u = clamp01((t - o.t0) / 0.28), e = easeOutBack(clamp01((t - o.t0 - 0.16) / 0.22)), cx = o.x * w, cy = o.y * h;
  const bw = Math.max(String(o.text).length * fs * 0.62, String(o.sub ?? "").length * fs * 0.36) + fs * 1.6, bh = fs * (o.sub ? 2.5 : 1.8), dx = cx - p.x, dy = cy - p.y, L = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - Math.min(bw / 2 / Math.abs(dx / L || 1e-6), bh / 2 / Math.abs(dy / L || 1e-6)) / L), n = Math.max(2, Math.floor((L * k) / (fs * 0.42)));
  return <Svg w={w} h={h}>{Array.from({ length: n }, (_, i) => { const q = (i + 1) / n; return q * k <= u ? <circle key={i} cx={p.x + dx * k * q} cy={p.y + dy * k * q} r={fs * 0.115} fill="#FFFDF6" stroke={INK} strokeWidth={fs * 0.07} /> : null; })}
    <circle cx={p.x} cy={p.y} r={fs * (0.3 + 0.05 * Math.sin(t * 6))} fill="none" stroke={INK} strokeWidth={fs * 0.24} /><circle cx={p.x} cy={p.y} r={fs * (0.3 + 0.05 * Math.sin(t * 6))} fill="none" stroke={col} strokeWidth={fs * 0.13} />
    <g transform={`translate(${cx},${cy}) scale(${e})`}><rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={fs * 0.36} fill="#FFFDF6" stroke={INK} strokeWidth={h * 0.0055} /><rect x={-bw / 2 + fs * 0.3} y={-bh / 2 + fs * 0.32} width={fs * 0.16} height={bh - fs * 0.64} rx={fs * 0.08} fill={col} />
      <text x={fs * 0.14} y={o.sub ? -fs * 0.06 : fs * 0.36} textAnchor="middle" fill={INK} style={{ font: `900 ${fs}px ${FONT}` }}>{o.text}</text>{o.sub ? <text x={fs * 0.14} y={fs * 0.78} textAnchor="middle" fill={INK} opacity={0.75} style={{ font: `800 ${fs * 0.58}px ${FONT}` }}>{o.sub}</text> : null}</g></Svg>; };

/** dotted force / motion / sound vectors drawn on the 3D world.  o: list [{ from, to (world) , col, label, labelAt ("from": label beside the tail instead of past the head), n (parallel lines), arc (screen bow), ldx / ldy (label nudge, metres on screen) }], t0, t1; dots run toward the head */
const Vectors: React.FC<HudProps> = ({ o, t, w, h, proj, metre }) => { if (t < o.t0 || t > (o.t1 ?? 1e9)) return null; return <Svg w={w} h={h}>{(o.list as { from: V3; to: V3; col?: string; label?: string; labelAt?: "from"; n?: number; arc?: number; ldx?: number; ldy?: number }[]).map((v, k) => {
  const A = proj(v.from), B = proj(v.to), s = Math.min(metre(v.from), o.cap ?? Infinity), u = clamp01((t - o.t0 - k * 0.12) / 0.35), dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, col = v.col ?? "#E8604C", N = v.n ?? 1, r = s * 0.017, bow = (v.arc ?? 0) * L;
  const P = (q: number, off: number) => [A.x + dx * q + nx * (off + bow * 4 * q * (1 - q)), A.y + dy * q + ny * (off + bow * 4 * q * (1 - q))];
  return <g key={k}>{Array.from({ length: N }, (_, j) => { const off = (j - (N - 1) / 2) * s * 0.13, m = Math.max(3, Math.round(L / (r * 4.2))), E = P(u, off), F = P(Math.max(0, u - 0.03), off), a = Math.atan2(E[1] - F[1], E[0] - F[0]), hs = s * 0.062;
    return <g key={j}>{Array.from({ length: m }, (_, i) => { const q = (i + ((t * 2.2) % 1)) / m; if (q > u - (hs * 0.9) / L) return null; const p = P(q, off); return <circle key={i} cx={p[0]} cy={p[1]} r={r} fill={col} stroke={INK} strokeWidth={r * 0.55} />; })}
      <path d={`M ${hs} 0 L ${-hs * 0.55} ${hs * 0.78} L ${-hs * 0.2} 0 L ${-hs * 0.55} ${-hs * 0.78} Z`} transform={`translate(${E[0]},${E[1]}) rotate(${(a * 180) / Math.PI})`} fill={col} stroke={INK} strokeWidth={r * 0.7} strokeLinejoin="round" /></g>; })}
    {v.label ? <text x={v.labelAt === "from" ? A.x - (dx / L) * s * 0.1 : B.x + (dx / L) * s * 0.1 + (v.ldx ?? 0) * s} y={(v.labelAt === "from" ? A.y - (dy / L) * s * 0.1 : B.y + (dy / L) * s * 0.1) - s * 0.05 + (v.ldy ?? 0) * s} textAnchor={(v.labelAt === "from" ? dx > 0 : dx < 0) ? "end" : "start"} fill="#FFFFFF" stroke={INK} strokeWidth={s * 0.03} paintOrder="stroke" strokeLinejoin="round" opacity={u} style={{ font: `900 ${s * 0.12}px ${FONT}` }}>{v.label}</text> : null}</g>; })}</Svg>; };

registerHud("callout", Callout); registerHud("vectors", Vectors); registerHud("bubble", Bubble); registerHud("zzz", Zzz); registerHud("dial", Dial); registerHud("card", Card); registerHud("rewind", Rewind); registerHud("streaks", Streaks); registerHud("tether", Tether); registerHud("burst", Burst); registerHud("sparks", Sparks);
