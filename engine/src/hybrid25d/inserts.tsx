// Hybrid25D v1 HTML/SVG layer: macro prop insert, cutaway diagram, caption bar, role badge, title badge and cheap VFX.
// No WebGL, no CSS blur/filters: flat shapes + gradients only (cheap in software rendering).
import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill } from "remotion";
import { CAST } from "./cast";
import { POSE_DEFAULT, Pose2D } from "./rig2d";
import { INK, SON } from "./palette";
import { clamp01, easeOutBack, easeOutCubic, easeInOutCubic, hash, lerp, springStep } from "./motion";

const FONT = "Inter, 'Inter Display', 'DejaVu Sans', sans-serif";
const CREAM = "#FBF4E6";

// ---------- MacroPropInsert: the Son's sneaker side dial, drawn by the SAME cast code as the puppet ----------
export const MacroPropInsert: React.FC<{ t: number; dur: number; w: number; h: number }> = ({ t, dur, w, h }) => {
  const ref = useRef<HTMLCanvasElement>(null), port = h > w;
  const glow = clamp01((t - 0.35) / 0.9), push = easeInOutCubic(t / dur);
  useLayoutEffect(() => {
    const cv = ref.current!, c = cv.getContext("2d")!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    const L = (port ? 0.7 : 0.62) * w * (1 + 0.1 * push), sh = L * 0.46;
    const pose: Pose2D = { ...POSE_DEFAULT, sneakerGlow: glow + 0.04 * Math.sin(t * 9) * glow, t };
    c.translate(w * 0.5 - L * 0.14, h * (port ? 0.56 : 0.66)); c.rotate(-0.05 + 0.03 * push);
    CAST.son.drawShoe(c, 0, 0, L, sh, 1, Math.max(6, L * 0.012), pose, 0);
    // laces: short white criss-crosses straddling the tongue line (toe-ward), a small bow at the collar; ink-outlined
    const lw = Math.max(4, L * 0.0085), P0: [number, number] = [-0.05 * L, -1.0 * sh], P1: [number, number] = [0.19 * L, -0.79 * sh];
    const dx = P1[0] - P0[0], dy = P1[1] - P0[1], dl = Math.hypot(dx, dy), ux = dx / dl, uy = dy / dl, nx = -uy, ny = ux, q = L * 0.03;
    const pass = (draw: () => void) => { for (const [col, w2] of [[INK, lw * 2.1], ["#F6F3EC", lw]] as [string, number][]) { c.strokeStyle = col; c.lineWidth = w2; c.lineCap = "round"; draw(); } };
    for (const s0 of [0.22, 0.45, 0.68, 0.9]) { const x = P0[0] + dx * s0, y = P0[1] + dy * s0;
      pass(() => { c.beginPath(); c.moveTo(x - ux * q - nx * q, y - uy * q - ny * q); c.lineTo(x + ux * q + nx * q, y + uy * q + ny * q); c.moveTo(x - ux * q + nx * q, y - uy * q + ny * q); c.lineTo(x + ux * q - nx * q, y + uy * q - ny * q); c.stroke(); }); }
    pass(() => { const x = P0[0] + dx * 0.04, y = P0[1] + dy * 0.04 - sh * 0.02; c.beginPath(); c.ellipse(x - L * 0.03, y - sh * 0.05, L * 0.028, sh * 0.045, -0.7, 0, 7); c.stroke();
      c.beginPath(); c.ellipse(x + L * 0.025, y - sh * 0.06, L * 0.026, sh * 0.042, 0.5, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - L * 0.02, y + sh * 0.09, x - L * 0.05, y + sh * 0.13); c.stroke(); });
  }, [t, w, h, glow, push, port]);
  const callIn = easeOutBack(clamp01((t - 0.55) / 0.35)), L = (port ? 0.7 : 0.62) * w * (1 + 0.1 * push);
  const dial = { x: w * 0.5 - L * 0.14 - 0.12 * L, y: h * (port ? 0.56 : 0.66) - 0.62 * L * 0.46 };
  // v2: pill box is computed (not guessed) so the leader can end ON its nearest edge. Portrait: the pill sits up-LEFT of
  // the dial (the lace bow is up-right), so the leader never runs through the laces; landscape: up-right as before.
  const fs = Math.round((port ? 0.045 : 0.026) * w), padY = h * 0.012, padX = w * 0.02, pillW = 14 * (0.64 * fs + 1.5) + 2 * padX, pillH = fs * 1.25 + 2 * padY;
  const lab = { x: port ? Math.max(w * 0.06, dial.x - pillW * 0.62) : dial.x + 0.2 * w, y: Math.max(h * (port ? 0.2 : 0.16), dial.y - (port ? 0.16 : 0.22) * h) }; // pill always fully inside the frame
  const pTop = lab.y - h * 0.035 - fs * 1.3, box = { x0: lab.x, x1: lab.x + pillW, y0: pTop, y1: pTop + pillH };
  // portrait: land on the pill's bottom edge LEFT of the dial so the leader angles up-left, clear of the lace bow (up-right)
  const nx = port ? Math.max(box.x0 + w * 0.03, Math.min(box.x1 - w * 0.03, dial.x - L * 0.12)) : Math.max(box.x0, Math.min(box.x1, dial.x));
  const near = { x: nx, y: Math.max(box.y0, Math.min(box.y1, dial.y)) };
  const lv = Math.hypot(near.x - dial.x, near.y - dial.y) || 1, rr = L * 0.095, lead = { x1: dial.x + (near.x - dial.x) / lv * rr, y1: dial.y + (near.y - dial.y) / lv * rr, x2: near.x, y2: near.y };
  const ticks = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, r0 = L * 0.068 * callIn, r1 = r0 + L * (i % 3 ? 0.012 : 0.022); return { x1: dial.x + Math.cos(a) * r0, y1: dial.y + Math.sin(a) * r0, x2: dial.x + Math.cos(a) * r1, y2: dial.y + Math.sin(a) * r1, on: i / 12 <= glow }; });
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse at 45% 55%, #FFF3DC 0%, #F3D9B4 55%, #D9B48C 100%)` }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: h * (port ? 0.56 : 0.66) + 4, height: h, background: "linear-gradient(#CFA57A, #B98E66)" }} />
    <div style={{ position: "absolute", left: w * 0.12, width: w * 0.76, top: h * (port ? 0.56 : 0.66) - h * 0.012, height: h * 0.04, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(60,38,20,0.45), rgba(60,38,20,0))" }} />
    <canvas ref={ref} width={w} height={h} style={{ position: "absolute", inset: 0 }} />
    <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
      <g opacity={clamp01(callIn)}>
        <circle cx={dial.x} cy={dial.y} r={L * 0.06 * callIn} fill="none" stroke={SON.shoeAccent} strokeWidth={w * 0.004} />
        {ticks.map((k, i) => <line key={i} x1={k.x1} y1={k.y1} x2={k.x2} y2={k.y2} stroke={k.on ? "#6FE3D8" : INK} strokeWidth={w * 0.0028} strokeLinecap="round" />)}
        <line x1={lead.x1} y1={lead.y1} x2={lead.x2} y2={lead.y2} stroke={INK} strokeWidth={w * 0.003} strokeLinecap="round" />
        <circle cx={lead.x2} cy={lead.y2} r={w * 0.0045} fill={INK} />
      </g>
    </svg>
    <div style={{ position: "absolute", left: lab.x, top: pTop, width: pillW, height: pillH, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap",
      transform: `scale(${callIn})`, transformOrigin: port ? "100% 100%" : "0% 100%", background: INK, color: CREAM, borderRadius: w * 0.012,
      padding: `${padY}px ${padX}px`, font: `800 ${fs}px ${FONT}`, lineHeight: 1, letterSpacing: 1.5, gap: fs * 0.3 }}>SIDE DIAL <span style={{ color: "#6FE3D8" }}>{Math.round(glow * 100)}%</span></div>
  </AbsoluteFill>;
};

// ---------- CrossSectionDiagram: dark blueprint cutaway (#17202C); the sole stack explodes apart, one leader + label per layer ----------
export const CrossSectionDiagram: React.FC<{ t: number; w: number; h: number }> = ({ t, w, h }) => {
  const port = h > w, ex = easeInOutCubic(clamp01((t - 0.25) / 0.7)), S = port ? w * 0.5 : w * 0.42, x0 = port ? w * 0.07 : w * 0.14, sw = Math.max(3, w * 0.0028);
  const top = port ? h * 0.25 : h * 0.19, gap = (port ? h * 0.055 : h * 0.055) * ex;
  const layers = [ // assembled thickness (fraction of S); exploded: stacked with `gap` between
    { name: "Knit upper", col: SON.shoeUpper, hh: 0.2, inset: 0.1 },
    { name: "Side dial", col: "#8FF7EC", hh: 0.07, inset: 0.38, dial: true },
    { name: "LED ring", col: SON.shoeAccent, hh: 0.035, inset: 0.06 },
    { name: "Foam midsole", col: "#F4F4F1", hh: 0.09, inset: 0 },
    { name: "Grip outsole", col: "#C9D2D8", hh: 0.045, inset: 0 },
  ];
  let y = top; const lx = port ? x0 + S + w * 0.04 : x0 + S + w * 0.06, fs = Math.round((port ? 0.04 : 0.024) * w);
  return <AbsoluteFill style={{ background: "#17202C" }}>
    <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
      <defs><radialGradient id="ledGlow"><stop offset="0%" stopColor="#8FF7EC" stopOpacity={0.75} /><stop offset="45%" stopColor="#6FE3D8" stopOpacity={0.35} /><stop offset="100%" stopColor="#6FE3D8" stopOpacity={0} /></radialGradient>
        <pattern id="grid" width={w / 24} height={w / 24} patternUnits="userSpaceOnUse"><path d={`M ${w / 24} 0 L 0 0 0 ${w / 24}`} fill="none" stroke="#24324A" strokeWidth={1.5} /></pattern></defs>
      <rect width={w} height={h} fill="url(#grid)" />
      <text x={w * 0.5} y={h * (port ? 0.16 : 0.12)} textAnchor="middle" fill={CREAM} style={{ font: `800 ${Math.round((port ? 0.06 : 0.034) * w)}px ${FONT}`, letterSpacing: 3 }}>INSIDE THE DIAL</text>
      {layers.map((l, i) => {
        const hh = l.hh * S * 0.8, pad = l.dial ? hh * 1.1 : 0, /* v1.4: the dial's clear space is constant (never scales with the explode), so it never touches the LED bar mid-fade */ yy = y + pad, inA = clamp01((t - 0.05 - i * 0.07) / 0.25), glow = l.name === "LED ring" || l.dial ? 0.55 + 0.45 * Math.sin(t * 8) : 0;
        y += hh + gap + pad * 2.1; // the dial circle (r = 0.95 hh) + glow ring (1.5 hh) get clear space above and below
        const lw = l.dial ? hh * 2.2 : S * (1 - 2 * l.inset), lxx = l.dial ? x0 + S * l.inset : x0 + S * l.inset, cy = yy + hh / 2;
        return <g key={i} opacity={inA}>
          {/* LED ring: a soft glow pulse BEHIND the bar (gradient, no CSS blur), centred on it; no stray hollow ring */}
          {glow && !l.dial ? <ellipse cx={lxx + lw / 2} cy={cy} rx={lw * (0.56 + 0.04 * glow)} ry={hh * (2.6 + 0.8 * glow)} fill="url(#ledGlow)" opacity={(0.45 + 0.55 * glow) * ex} /> : null}
          {l.dial ? <circle cx={lxx + hh} cy={cy} r={hh * 0.95} fill={l.col} stroke={CREAM} strokeWidth={sw} /> : <rect x={lxx} y={yy} width={lw} height={hh} rx={Math.min(hh * 0.45, S * 0.04)} fill={l.col} stroke={CREAM} strokeWidth={sw} />}
          {glow && l.dial ? <circle cx={lxx + hh} cy={cy} r={hh * 1.5} fill="none" stroke="#6FE3D8" strokeWidth={sw * 1.2} opacity={glow * ex} /> : null}
          <g opacity={ex}><line x1={(l.dial ? lxx + hh * 2.1 : lxx + lw) + sw * 3} y1={cy} x2={lx - sw * 3} y2={cy} stroke="#6FE3D8" strokeWidth={sw * 0.8} strokeDasharray={`${sw * 3} ${sw * 2}`} />
            <circle cx={lx - sw * 3} cy={cy} r={sw * 1.6} fill="#6FE3D8" />
            <text x={lx + sw * 2} y={cy + fs * 0.35} fill={CREAM} style={{ font: `700 ${fs}px ${FONT}` }}>{l.name}</text></g>
        </g>;
      })}
    </svg>
  </AbsoluteFill>;
};

// ---------- CaptionBar: rounded navy bar, whole line slides up + fades (bar always fits its text) ----------
export const CaptionBar: React.FC<{ text: string; t: number; t0: number; t1: number; w: number; h: number }> = ({ text, t, t0, t1, w, h }) => {
  const port = h > w, a = clamp01((t - t0) / 0.18) * clamp01((t1 - t) / 0.15); if (a <= 0) return null;

  return <div style={{ position: "absolute", left: 0, right: 0, bottom: port ? h * 0.2 : h * 0.07, display: "flex", justifyContent: "center", opacity: a, transform: `translateY(${(1 - easeOutCubic(a)) * 24}px)` }}>
    <div style={{ background: "rgba(22,34,59,0.88)", color: CREAM, borderRadius: 999, padding: port ? "18px 38px" : "14px 34px", maxWidth: port ? w * 0.86 : w * 0.7, textAlign: "center",
      font: `700 ${Math.round(port ? w * 0.045 : h * 0.042)}px ${FONT}`, lineHeight: 1.25 }}>
      {text}
    </div></div>;
};

// ---------- RoleBadge: name pill + role, pops in with overshoot near the character's head ----------
export const RoleBadge: React.FC<{ name: string; role: string; color: string; t: number; x: number; y: number; w: number; h: number }> = ({ name, role, color, t, x, y, w, h }) => {
  // one size for every badge (font from the frame, never from the character), fast 0.2 s pop, clamped fully on screen
  const port = h > w, s = easeOutBack(clamp01(t / 0.2)), out = clamp01((t - 2.4) / 0.25); if (t < 0 || out >= 1) return null;
  const fs = Math.round(port ? w * 0.04 : h * 0.036), ew = fs * (name.length * 0.78 + role.length * 0.5 + 2.4), m = fs * 0.6;
  return <div style={{ position: "absolute", left: Math.min(w - ew / 2 - m, Math.max(ew / 2 + m, x)), top: Math.max(fs * 2.2, y), transform: `translate(-50%,-100%) scale(${s})`, transformOrigin: "50% 100%", opacity: 1 - easeInOutCubic(out), // exits by opacity only (no shrink)
    display: "flex", alignItems: "center", gap: fs * 0.4, whiteSpace: "nowrap", background: CREAM, border: `${Math.max(3, Math.round(fs * 0.12))}px solid ${INK}`, borderRadius: 999, padding: `${fs * 0.25}px ${fs * 0.6}px ${fs * 0.25}px ${fs * 0.3}px` }}>
    <span style={{ background: color, color: CREAM, borderRadius: 999, padding: `${fs * 0.12}px ${fs * 0.45}px`, font: `800 ${fs}px ${FONT}`, letterSpacing: 1.5 }}>{name}</span>
    <span style={{ color: INK, font: `700 ${Math.round(fs * 0.85)}px ${FONT}` }}>{role}</span>
  </div>;
};

export const TitleBadge: React.FC<{ text: string; sub: string; t: number; w: number; h: number }> = ({ text, sub, t, w, h }) => {
  if (t < 0) return null; const port = h > w, s = 0.75 + 0.25 * springStep(t, 2.6, 0.34), rot = -2 + 3.5 * Math.exp(-t * 5) * Math.cos(t * 2 * Math.PI * 2.6), s2 = easeOutCubic(clamp01((t - 0.3) / 0.3)), fs = Math.round(port ? w * 0.075 : h * 0.1);
  return <div style={{ position: "absolute", left: 0, right: 0, top: port ? h * 0.12 : h * 0.08, display: "flex", flexDirection: "column", alignItems: "center", gap: fs * 0.2 }}>
    <div style={{ opacity: clamp01(t / 0.12), transform: `scale(${s}) rotate(${rot}deg)`, background: CREAM, border: `${Math.round(fs * 0.08)}px solid ${INK}`, borderRadius: fs * 0.35, padding: `${fs * 0.1}px ${fs * 0.5}px`,
      boxShadow: `0 ${fs * 0.1}px 0 ${INK}`, font: `900 ${fs}px ${FONT}`, color: INK, letterSpacing: 2, whiteSpace: "nowrap" }}>{text}</div>
    <div style={{ opacity: s2, transform: `translateY(${(1 - s2) * 20}px)`, background: INK, color: "#6FE3D8", borderRadius: 999, padding: `${fs * 0.08}px ${fs * 0.4}px`, font: `800 ${Math.round(fs * 0.36)}px ${FONT}`, letterSpacing: 2 }}>{sub}</div>
  </div>;
};

// ---------- CheapVFX: impact ring, dust puffs, speed lines, sparkles, vignette (SVG, screen space via projectPoint) ----------
export const ImpactRing: React.FC<{ x: number; y: number; t: number; s: number }> = ({ x, y, t, s }) => {
  if (t < 0 || t > 0.4) return null; const u = easeOutCubic(t / 0.4);
  return <ellipse cx={x} cy={y} rx={s * (0.3 + 0.9 * u)} ry={s * (0.09 + 0.25 * u)} fill="none" stroke={CREAM} strokeWidth={Math.max(2, s * 0.06 * (1 - u))} opacity={1 - u} />;
};
// v2 directional dust burst: a ground-hugging fan thrown mostly toward `dir` (screen x: the travel / kick direction),
// big lazy puffs on the leading side, small fast wisps behind, 3 ballistic grit specks; every puff expands, drifts,
// slows (ease-out) and dissolves. Asymmetric by construction (no mirrored pairs). seed varies the scatter per event.
export const DustPuffs: React.FC<{ x: number; y: number; t: number; s: number; seed?: number; dir?: number; power?: number }> = ({ x, y, t, s, seed = 1, dir = 1, power = 1 }) => {
  const D = 0.95; if (t < 0 || t > D) return null; const u = t / D;
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const h1 = hash(seed * 7.1 + i * 1.37), h2 = hash(seed * 3.3 + i * 5.11), h3 = hash(seed + i * 9.7);
    const lead = i < 6, side = lead ? dir : -dir;                              // 6 leading, 3 trailing
    const ang = (lead ? 0.12 + 0.75 * h1 : 0.25 + 0.5 * h1), spd = s * power * (lead ? 0.55 + 0.5 * h2 : 0.25 + 0.2 * h2);
    const d = easeOutCubic(Math.min(1, u * (1.25 + 0.4 * h3))) * spd, delay = (lead ? 0 : 0.06) + 0.05 * h3, uu = clamp01((t - delay) / (D - delay));
    const r = s * (lead ? 0.07 + 0.08 * h2 : 0.045 + 0.035 * h2) * (0.55 + 1.35 * easeOutCubic(uu)), a = Math.pow(1 - uu, 1.5) * (uu > 0 ? 1 : 0);
    return { cx: x + side * Math.cos(ang) * d, cy: y - Math.sin(ang) * d * 0.42 - uu * s * 0.06 * h1, r, a, lead };
  });
  const grit = [0, 1, 2].map((i) => { const h1 = hash(seed * 11 + i * 3.7), vx = dir * s * (0.9 + 0.8 * h1), vy = s * (1.3 + 0.9 * hash(i + seed * 2)), tt = Math.min(t, 0.45);
    return { cx: x + vx * tt, cy: y - (vy * tt - 0.5 * 9 * s * tt * tt), a: clamp01(1 - t / 0.45), r: Math.max(1.5, s * 0.012) }; });
  return <g>
    <ellipse cx={x + dir * s * 0.12 * easeOutCubic(u)} cy={y} rx={s * (0.25 + 0.55 * easeOutCubic(u))} ry={s * (0.05 + 0.06 * easeOutCubic(u))} fill="#D9C8AC" fillOpacity={0.35 * Math.pow(1 - u, 2)} />
    {puffs.map((p, i) => p.a <= 0 ? null : <ellipse key={i} cx={p.cx} cy={p.cy} rx={p.r} ry={p.r * 0.78} fill="#EFE3CF" fillOpacity={0.82 * p.a}
      stroke={INK} strokeOpacity={p.lead ? 0.45 * p.a * (1 - u) : 0} strokeWidth={Math.max(1.2, s * 0.009)} />)}
    {grit.map((g, i) => g.a <= 0 ? null : <circle key={"g" + i} cx={g.cx} cy={g.cy} r={g.r} fill="#B9A585" opacity={g.a} />)}
  </g>;
};
export const SpeedLines: React.FC<{ x: number; y: number; t: number; s: number; dir: number }> = ({ x, y, t, s, dir }) => (
  <g>{[0, 1, 2, 3, 4].map((i) => { const ph = (t * 5 + hash(i) ) % 1, yy = y - s * (0.15 + 0.17 * i), len = s * (0.35 + 0.3 * hash(i * 7)), x0 = x - dir * s * (0.45 + ph * 0.5);
    return <line key={i} x1={x0} y1={yy} x2={x0 - dir * len} y2={yy} stroke={CREAM} strokeWidth={Math.max(2, s * 0.018)} strokeLinecap="round" opacity={0.85 * Math.sin(ph * Math.PI)} />; })}</g>
);
export const Sparkles: React.FC<{ x: number; y: number; t: number; s: number }> = ({ x, y, t, s }) => (
  <g>{[0, 1, 2, 3].map((i) => { const ph = (t * 1.6 + i * 0.27) % 1, a = Math.sin(ph * Math.PI), cx = x + s * (hash(i * 3.3) - 0.5) * 0.9, cy = y - s * (hash(i * 5.1) - 0.3) * 0.6 - ph * s * 0.15, r = s * 0.06 * a;
    return <path key={i} d={`M ${cx} ${cy - r} Q ${cx} ${cy} ${cx + r} ${cy} Q ${cx} ${cy} ${cx} ${cy + r} Q ${cx} ${cy} ${cx - r} ${cy} Q ${cx} ${cy} ${cx} ${cy - r} Z`} fill="#FFE9A8" stroke={INK} strokeWidth={Math.max(1.5, s * 0.01)} opacity={a} />; })}</g>
);
export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.32 }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 58%, rgba(40,24,12,${strength}) 100%)`, pointerEvents: "none" }} />
);
export const lerpPx = lerp;
