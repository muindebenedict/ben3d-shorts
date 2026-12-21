// Reusable episode overlays (registry.ts): "dial" (floating 0-1000 % friction dial), "card" (frame-in-frame cutaway window),
// "rewind" (tape rewind), "streaks" (speed), "tether" (taut strap between an actor and a prop), "burst" (shout / impact
// strokes). HTML/SVG only, deterministic, no filters.
import React from "react";
import { AbsoluteFill } from "remotion";
import { registerHud, HudProps } from "./registry";
import { INK } from "./palette";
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

/** o: deg (slope), dir (travel, +1 = right), n */
const Streaks: React.FC<HudProps> = ({ o, t, w, h }) => <Svg w={w} h={h}><g transform={`rotate(${o.deg ?? 0} ${w / 2} ${h / 2})`}>{Array.from({ length: (o.n as number) ?? 16 }, (_, i) => {
  const y = h * (-0.05 + 1.1 * hash(i * 3.1)), mid = Math.abs(y / h - 0.5) < 0.2, L = w * (0.12 + 0.3 * hash(i * 1.7)), x = w * 1.3 - ((t * (2.4 + 1.8 * hash(i * 5.3)) + hash(i * 9.7) * 2) % 2) * w * 0.9; if (mid && i % 3) return null;
  return <line key={i} x1={o.dir === -1 ? w - x : x} x2={o.dir === -1 ? w - x - L : x + L} y1={y} y2={y} stroke="#FFFFFF" strokeWidth={h * (0.002 + 0.005 * hash(i))} strokeLinecap="round" opacity={0.34 + 0.4 * hash(i * 2.2)} />; })}</g></Svg>;

/** o: actor, off (hand offset from the feet, metres), to (world point), t0, t1, sag */
const Tether: React.FC<HudProps> = ({ o, t, w, h, proj, metre, at }) => {
  const a = at(o.actor); if (!a || t < o.t0 || t > o.t1) return null;
  const p0: [number, number, number] = [a[0] + o.off[0], a[1] + o.off[1], a[2]], A = proj(p0), B = proj(o.to), s = metre(p0), sag = (o.sag ?? 0.02) * s + 0.006 * s * Math.sin(t * 60), d = `M ${A.x} ${A.y} Q ${(A.x + B.x) / 2} ${(A.y + B.y) / 2 + sag} ${B.x} ${B.y}`;
  return <Svg w={w} h={h}><g fill="none" strokeLinecap="round"><path d={d} stroke={INK} strokeWidth={s * 0.052} /><path d={d} stroke={PACK.strap} strokeWidth={s * 0.034} /><circle cx={A.x} cy={A.y} r={s * 0.045} stroke={INK} strokeWidth={s * 0.036} /><circle cx={A.x} cy={A.y} r={s * 0.045} stroke={PACK.strap} strokeWidth={s * 0.02} /></g></Svg>;
};

/** o: at (world), t0, t1 (sustained shout) , n, a0..a1 (deg, counter-clockwise), s, col */
const Burst: React.FC<HudProps> = ({ o, t, w, h, proj, metre }) => {
  if (t < o.t0 || t > (o.t1 ?? o.t0 + 0.5)) return null;
  const c = proj(o.at), s = metre(o.at) * (o.s ?? 1), u = clamp01((t - o.t0) / 0.18), pulse = o.t1 ? 1 + 0.12 * Math.sin(t * 30) : 1, n: number = o.n ?? 6, a0: number = o.a0 ?? 0, a1: number = o.a1 ?? 360;
  return <Svg w={w} h={h} o={o.t1 ? 1 : 1 - clamp01((t - o.t0 - 0.25) / 0.25)}>{Array.from({ length: n }, (_, i) => {
    const a = rad(lerp(a0, a1, n > 1 ? i / (a1 - a0 >= 360 ? n : n - 1) : 0)), r0 = s * 0.28 * pulse * lerp(0.6, 1, u), r1 = r0 + s * (i % 2 ? 0.16 : 0.24) * u * pulse;
    const q = { x1: c.x + Math.cos(a) * r0, y1: c.y - Math.sin(a) * r0, x2: c.x + Math.cos(a) * r1, y2: c.y - Math.sin(a) * r1, strokeLinecap: "round" as const };
    return <g key={i}><line {...q} stroke={INK} strokeWidth={s * 0.06} /><line {...q} stroke={o.col ?? "#FFE066"} strokeWidth={s * 0.032} /></g>; })}</Svg>;
};

/** sleeping Zs drifting up from a world point */
const Zzz: React.FC<HudProps> = ({ o, t, w, h, proj, metre }) => { const c = proj(o.at), s = metre(o.at); return <Svg w={w} h={h}>{[0, 1, 2].map((i) => { const u = (t * 0.45 + i / 3) % 1, fs = s * (0.1 + 0.13 * u);
  return <text key={i} x={c.x + s * (0.05 + 0.3 * u + 0.04 * Math.sin(u * 9))} y={c.y - s * 0.55 * u} opacity={Math.min(1, u * 5, (1 - u) * 3)} fill="#FFFFFF" stroke={INK} strokeWidth={fs * 0.2} paintOrder="stroke" strokeLinejoin="round" transform={`rotate(${-10 + 14 * u} ${c.x} ${c.y})`} style={{ font: `900 ${fs}px ${FONT}` }}>Z</text>; })}</Svg>; };

/** quoted line: big readable bubble placed clear of the face, tail toward the speaker.  o: t0, t1, x, y (centre, 0..1), text ("\\n" = new line), to ([x, y] 0..1) */
const Bubble: React.FC<HudProps> = ({ o, t, w, h }) => { if (t < o.t0 || t > o.t1) return null; const L = String(o.text).split("\n"), fs = h * (o.size ?? 0.056), bw = Math.max(...L.map((l) => l.length)) * fs * 0.57 + fs * 1.5, bh = L.length * fs * 1.22 + fs * 0.85, e = easeOutBack(clamp01((t - o.t0) / 0.2)), cx = o.x * w, cy = o.y * h, sw = h * 0.0065;
  const dx = o.to[0] * w - cx, dy = o.to[1] * h - cy, L0 = Math.hypot(dx, dy) || 1, k = Math.min(1, (Math.min(bw / 2 / Math.abs(dx / L0 || 1e-6), bh / 2 / Math.abs(dy / L0 || 1e-6)) + fs * 0.95) / L0), tx = dx * k, ty = dy * k, px = (-dy / L0) * fs * 0.42, py = (dx / L0) * fs * 0.42, bx = dx * k * 0.55, by = dy * k * 0.55, tail = `M ${bx + px} ${by + py} L ${tx} ${ty} L ${bx - px} ${by - py} Z`, r = fs * 0.62;
  return <Svg w={w} h={h}><g transform={`translate(${cx},${cy}) scale(${e})`}><g stroke={INK} strokeWidth={sw * 2} strokeLinejoin="round" fill="#FFFDF6"><path d={tail} /><rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={r} /></g><path d={tail} fill="#FFFDF6" /><rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx={r} fill="#FFFDF6" />
    {L.map((l, i) => <text key={i} y={-bh / 2 + fs * (1.3 + 1.22 * i)} textAnchor="middle" fill={INK} style={{ font: `800 ${fs}px ${FONT}` }}>{l}</text>)}</g></Svg>; };

registerHud("bubble", Bubble); registerHud("zzz", Zzz); registerHud("dial", Dial); registerHud("card", Card); registerHud("rewind", Rewind); registerHud("streaks", Streaks); registerHud("tether", Tether); registerHud("burst", Burst);
