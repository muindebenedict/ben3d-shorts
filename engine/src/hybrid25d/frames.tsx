// Hybrid25D v2 frame-in-frame overlays + speech cards + transition overlays. HTML/SVG only, deterministic in t.
// No CSS blur/filter: desaturation uses a mix-blend "saturation" layer, scanlines/grain are flat shapes.
// Our own designs (layout grammar from the v2 audit), never traced from the reference.
import React from "react";
import { AbsoluteFill } from "remotion";
import { INK } from "./palette";
import { clamp01, easeOutBack, easeOutCubic, hash } from "./motion";

const FONT = "Inter, 'Inter Display', 'DejaVu Sans', sans-serif", MONO = "'DejaVu Sans Mono', Consolas, monospace", CREAM = "#FBF4E6";
export type FrameKind = "cctv" | "camcorder" | "vhs_pause" | "phone" | "tv" | "live" | "glass" | "mesh";
export type FrameSpec = { kind: FrameKind; t0?: number; t1?: number; label?: string; clock?: string; fps?: number;
  lines?: { who?: string; text: string; me?: boolean }[]; typing?: string; progress?: number; viewers?: number; inset?: number; bg?: string };
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
const clockAt = (base: string, t: number) => { const [hh, mm, ss] = base.split(":").map(Number), s = hh * 3600 + mm * 60 + ss + Math.floor(t); return `${pad((s / 3600) % 24)}:${pad((s / 60) % 60)}:${pad(s % 60)}`; };
const Brackets: React.FC<{ w: number; h: number; m: number; L: number; sw: number; col: string }> = ({ w, h, m, L, sw, col }) => (
  <g stroke={col} strokeWidth={sw} fill="none" strokeLinecap="square">
    <path d={`M ${m} ${m + L} V ${m} H ${m + L}`} /><path d={`M ${w - m - L} ${m} H ${w - m} V ${m + L}`} />
    <path d={`M ${m} ${h - m - L} V ${h - m} H ${m + L}`} /><path d={`M ${w - m - L} ${h - m} H ${w - m} V ${h - m - L}`} /></g>
);
const Grain: React.FC<{ t: number; w: number; h: number; n?: number; fps?: number; a?: number }> = ({ t, w, h, n = 160, fps = 12, a = 0.18 }) => {
  const f = Math.floor(t * fps); // grain re-rolls at the footage frame rate, not every render frame
  return <g>{Array.from({ length: n }, (_, i) => <rect key={i} x={hash(f * 13.1 + i) * w} y={hash(f * 7.7 + i * 3.3) * h} width={Math.max(1, w * 0.0018)} height={Math.max(1, w * 0.0018)} fill={hash(i + f) > 0.5 ? "#FFFFFF" : "#000000"} opacity={a} />)}</g>;
};
const Scan: React.FC<{ a?: number; gap?: number }> = ({ a = 0.12, gap = 4 }) => (
  <AbsoluteFill style={{ background: `repeating-linear-gradient(0deg, rgba(0,0,0,${a}) 0px, rgba(0,0,0,${a}) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) ${gap}px)`, pointerEvents: "none" }} />
);
const Desat: React.FC<{ a: number; tint?: string }> = ({ a, tint }) => (<>
  <AbsoluteFill style={{ background: "#808080", mixBlendMode: "saturation", opacity: a, pointerEvents: "none" }} />
  {tint ? <AbsoluteFill style={{ background: tint, mixBlendMode: "multiply", opacity: CCTV.tintA, pointerEvents: "none" }} /> : null}
</>);
/** CCTV grade, shared by the CSS fallback (fxMode "svg") and the WebGL pass (post.tsx, fxMode "gl") so they cannot drift */
export const CCTV = { desat: 0.42, tint: "#7FB3B5", tintA: 0.35, color: "#3E8E93", colorA: 0.3, screen: "#2C4A4D", screenA: 0.22,
  scanA: 0.1, scanGap: 3, vigRgb: "5,15,18", vigColor: "#050F12", vigA: 0.55, vigStop: 0.55 };

/** gl: the CCTV grade is drawn in WebGL (post.tsx); only the HUD (grain, brackets, labels) is drawn here */
export const FrameOverlay: React.FC<{ f: FrameSpec; t: number; w: number; h: number; gl?: boolean }> = ({ f, t, w, h, gl }) => {
  const port = h > w, u = Math.min(w, h), fs = Math.round(u * (port ? 0.04 : 0.032)), m = u * 0.045, sw = Math.max(2, u * 0.005);
  if ((f.t0 !== undefined && t < f.t0) || (f.t1 !== undefined && t > f.t1)) return null;
  switch (f.kind) {
    case "cctv": return <>
      {gl ? null : <>{/* fxMode "svg" fallback: the same grade as CSS layers (fxMode "gl" draws it in WebGL: post.tsx CctvPostGL) */}
        <Desat a={CCTV.desat} tint={CCTV.tint} />
        {/* polish 2: hue pull to the reference teal (warm -27) + a low lift (val 0.36): security sensors crush colour, not light.
            cloud check (AUDIT 6b): 0.40 gave sat 0.40 / warm -33; 0.30 gives 0.344 / -26.6 vs ref 0.350 / -26.9 */}
        <AbsoluteFill style={{ background: CCTV.color, mixBlendMode: "color", opacity: CCTV.colorA, pointerEvents: "none" }} />
        <AbsoluteFill style={{ background: CCTV.screen, mixBlendMode: "screen", opacity: CCTV.screenA, pointerEvents: "none" }} /><Scan a={CCTV.scanA} gap={CCTV.scanGap} />{/* polish 1: measured ref CCTV sat 0.35 / warm -27 (0.75 desat gave 0.10) */}
        <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) ${CCTV.vigStop * 100}%, rgba(${CCTV.vigRgb},${CCTV.vigA}) 100%)` }} /></>}
      <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
        <Grain t={t} w={w} h={h} fps={f.fps ?? 12} a={0.14} /><Brackets w={w} h={h} m={m} L={u * 0.08} sw={sw} col="#E9F2F2" />
        <g transform={`translate(${m * 1.6},${m * 1.7})`}><rect x={0} y={-fs * 0.45} width={fs * 1.25} height={fs * 0.9} rx={fs * 0.12} fill="none" stroke="#E9F2F2" strokeWidth={sw * 0.8} />
          <path d={`M ${fs * 1.3} ${-fs * 0.1} L ${fs * 1.75} ${-fs * 0.38} V ${fs * 0.38} L ${fs * 1.3} ${fs * 0.1} Z`} fill="#E9F2F2" />
          {Math.floor(t * 1.6) % 2 === 0 ? <circle cx={fs * 2.25} cy={0} r={fs * 0.22} fill="#E5484D" /> : null}
          <text x={fs * 2.7} y={fs * 0.35} fill="#E9F2F2" style={{ font: `700 ${fs}px ${MONO}`, letterSpacing: 1 }}>{f.label ?? "CAM 02"}</text></g>
        <text x={w - m * 1.6} y={h - m * 1.6} textAnchor="end" fill="#E9F2F2" style={{ font: `700 ${fs}px ${MONO}`, letterSpacing: 1 }}>{clockAt(f.clock ?? "23:41:07", t)}</text>
      </svg></>;
    case "camcorder": case "vhs_pause": { const pause = f.kind === "vhs_pause";
      const bands = pause ? [0, 1, 2].map((i) => { const y = (hash(Math.floor(t * 15) * 3.1 + i) * 0.85 + 0.05) * h; return { y, hh: h * (0.008 + 0.018 * hash(i * 7 + Math.floor(t * 15))) }; }) : [];
      return <>{pause ? <Desat a={0.25} /> : null}<Scan a={pause ? 0.14 : 0.06} gap={pause ? 3 : 5} />
        <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
          {bands.map((b, i) => <g key={i}><rect x={0} y={b.y} width={w} height={b.hh} fill="#FFFFFF" opacity={0.28} /><rect x={w * 0.004} y={b.y + b.hh * 0.6} width={w} height={b.hh * 0.4} fill="#FF3B6B" opacity={0.18} /><rect x={-w * 0.004} y={b.y} width={w} height={b.hh * 0.4} fill="#29E1FF" opacity={0.18} /></g>)}
          <Brackets w={w} h={h} m={m} L={u * 0.06} sw={sw} col="#FFFFFF" />
          {pause ? <g transform={`translate(${m * 1.6},${m * 2})`}><rect x={0} y={-fs * 0.42} width={fs * 0.28} height={fs * 0.84} fill="#FFFFFF" /><rect x={fs * 0.45} y={-fs * 0.42} width={fs * 0.28} height={fs * 0.84} fill="#FFFFFF" />
              <text x={fs * 1.1} y={fs * 0.36} fill="#FFFFFF" style={{ font: `800 ${fs}px ${MONO}` }}>PAUSE</text></g>
            : <g transform={`translate(${m * 1.6},${m * 2})`}>{Math.floor(t * 1.6) % 2 === 0 ? <circle cx={fs * 0.35} cy={0} r={fs * 0.3} fill="#E5484D" /> : null}
              <text x={fs * 0.9} y={fs * 0.36} fill="#FFFFFF" style={{ font: `800 ${fs}px ${MONO}` }}>REC</text></g>}
          <text x={w - m * 1.6} y={m * 2 + fs * 0.36} textAnchor="end" fill="#FFFFFF" style={{ font: `700 ${fs}px ${MONO}` }}>{`00:${pad((t / 60) % 60)}:${pad(t % 60)}:${pad((t * 25) % 25)}`}</text>
          <g transform={`translate(${w - m * 1.6 - fs * 1.6},${h - m * 2})`}><rect x={0} y={-fs * 0.35} width={fs * 1.4} height={fs * 0.7} rx={fs * 0.1} fill="none" stroke="#FFFFFF" strokeWidth={sw * 0.7} />
            {[0, 1, 2].map((i) => <rect key={i} x={fs * (0.12 + i * 0.4)} y={-fs * 0.22} width={fs * 0.32} height={fs * 0.44} fill="#FFFFFF" />)}</g>
          <g stroke="#FFFFFF" strokeWidth={sw * 0.7} fill="none" opacity={0.8}><rect x={w / 2 - u * 0.06} y={h / 2 - u * 0.045} width={u * 0.12} height={u * 0.09} /></g>
        </svg></>; }
    case "tv": { // screen-in-screen: the 3D shot plays inside a rounded player; the wall around it is flat
      const ins = f.inset ?? (port ? 0.08 : 0.12), x0 = w * ins, y0 = h * (port ? 0.3 : ins), x1 = w - x0, y1 = port ? h * 0.62 : h - y0, r = u * 0.02, pr = clamp01(f.progress ?? t / 8);
      const hole = `M0 0 H${w} V${h} H0 Z M${x0 + r} ${y0} H${x1 - r} Q${x1} ${y0} ${x1} ${y0 + r} V${y1 - r} Q${x1} ${y1} ${x1 - r} ${y1} H${x0 + r} Q${x0} ${y1} ${x0} ${y1 - r} V${y0 + r} Q${x0} ${y0} ${x0 + r} ${y0} Z`;
      const by = y1 - (y1 - y0) * 0.09, bx0 = x0 + (x1 - x0) * 0.1, bx1 = x1 - (x1 - x0) * 0.05;
      return <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
        <path d={hole} fillRule="evenodd" fill={f.bg ?? "#C98E55"} /><path d={hole} fillRule="evenodd" fill="url(#tvWall)" />
        <defs><radialGradient id="tvWall" cx="50%" cy="45%" r="75%"><stop offset="40%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.35} /></radialGradient></defs>
        <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} rx={r} fill="none" stroke={INK} strokeWidth={sw * 2.2} />
        <rect x={x0} y={by - u * 0.03} width={x1 - x0} height={y1 - by + u * 0.03} fill="url(#tvShade)" /><defs><linearGradient id="tvShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.45} /></linearGradient></defs>
        {Math.floor(t * 0.5) % 2 === 0 ? <path d={`M ${x0 + (x1 - x0) * 0.035} ${by - fs * 0.35} l ${fs * 0.6} ${fs * 0.35} l ${-fs * 0.6} ${fs * 0.35} Z`} fill="#FFFFFF" />
          : <g fill="#FFFFFF"><rect x={x0 + (x1 - x0) * 0.035} y={by - fs * 0.35} width={fs * 0.2} height={fs * 0.7} /><rect x={x0 + (x1 - x0) * 0.035 + fs * 0.35} y={by - fs * 0.35} width={fs * 0.2} height={fs * 0.7} /></g>}
        <line x1={bx0} y1={by} x2={bx1} y2={by} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={sw * 1.2} strokeLinecap="round" />
        <line x1={bx0} y1={by} x2={bx0 + (bx1 - bx0) * pr} y2={by} stroke="#E5484D" strokeWidth={sw * 1.2} strokeLinecap="round" /><circle cx={bx0 + (bx1 - bx0) * pr} cy={by} r={sw * 1.8} fill="#FFFFFF" />
      </svg>; }
    case "phone": { // full-frame chat app on a phone held up to camera; the 3D world stays visible, dimmed, behind it
      const pw = port ? w * 0.74 : h * 0.5, ph = port ? h * 0.66 : h * 0.92, px = (w - pw) / 2, py = port ? h * 0.12 : h * 0.04, rr = pw * 0.09, bz = pw * 0.035;
      const cfs = Math.round(pw * 0.048), typed = f.typing ? f.typing.slice(0, Math.floor(clamp01((t - (f.t0 ?? 0) - 0.4) / 1.6) * f.typing.length)) : "";
      const lines = f.lines ?? []; let yy = py + bz + ph * 0.14;
      return <>
        <AbsoluteFill style={{ background: "rgba(16,22,40,0.45)" }} />
        <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
          <rect x={px} y={py} width={pw} height={ph} rx={rr} fill={INK} /><rect x={px + bz} y={py + bz} width={pw - 2 * bz} height={ph - 2 * bz} rx={rr * 0.75} fill="#F4F6FB" />
          <rect x={px + bz} y={py + bz} width={pw - 2 * bz} height={ph * 0.09} rx={rr * 0.75} fill="#E3E8F3" /><circle cx={px + pw * 0.16} cy={py + bz + ph * 0.045} r={ph * 0.022} fill="#9AA9C8" />
          <text x={px + pw * 0.22} y={py + bz + ph * 0.055} fill={INK} style={{ font: `800 ${cfs}px ${FONT}` }}>{f.label ?? "Mum"}</text>
          {lines.map((l, i) => { const show = easeOutBack(clamp01((t - (f.t0 ?? 0) - i * 0.5) / 0.25)); if (show <= 0) return null;
            const bw = Math.min(pw * 0.7, cfs * (l.text.length * 0.55 + 2)), bh = cfs * 2, bx = l.me ? px + pw - bz - pw * 0.05 - bw : px + bz + pw * 0.05, y = yy; yy += bh + cfs * 0.6;
            return <g key={i} transform={`translate(${bx + bw / 2},${y + bh / 2}) scale(${show}) translate(${-bw / 2},${-bh / 2})`}>
              <rect width={bw} height={bh} rx={bh / 2} fill={l.me ? "#2F7BF5" : "#FFFFFF"} stroke={l.me ? "none" : "#D5DCEA"} strokeWidth={sw * 0.6} />
              <text x={cfs * 0.9} y={bh * 0.64} fill={l.me ? "#FFFFFF" : INK} style={{ font: `600 ${cfs}px ${FONT}` }}>{l.text}</text></g>; })}
          <rect x={px + bz + pw * 0.04} y={py + ph - bz - ph * 0.1} width={pw * 0.68} height={ph * 0.065} rx={ph * 0.0325} fill="#FFFFFF" stroke="#C9D2E4" strokeWidth={sw * 0.6} />
          <text x={px + bz + pw * 0.08} y={py + ph - bz - ph * 0.058} fill={typed ? INK : "#9AA3B5"} style={{ font: `500 ${cfs}px ${FONT}` }}>{typed || "Message"}{typed && Math.floor(t * 3) % 2 ? "|" : ""}</text>
          <circle cx={px + pw - bz - pw * 0.11} cy={py + ph - bz - ph * 0.0675} r={ph * 0.032} fill="#2F7BF5" /><path d={`M ${px + pw - bz - pw * 0.13} ${py + ph - bz - ph * 0.08} l ${ph * 0.03} ${ph * 0.0125} l ${-ph * 0.03} ${ph * 0.0125} Z`} fill="#FFFFFF" />
        </svg></>; }
    case "live": { // livestream: LIVE pill + viewers, chat column scrolling up from the bottom, floating hearts
      const msgs = f.lines ?? [], cw = port ? w * 0.62 : w * 0.3, cx = m, cfs = Math.round(fs * 0.85), lh = cfs * 1.7, vis = Math.floor(t / 0.6) + 1;
      const cols = ["#F2A541", "#6FD3C7", "#F2789F", "#9EB6FF", "#B5E07A"];
      return <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
        <defs><linearGradient id="liveFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.45} /></linearGradient></defs>
        <rect x={0} y={h * 0.5} width={cw + m * 2} height={h * 0.5} fill="url(#liveFade)" />
        <g transform={`translate(${m},${m * 1.4})`}><rect x={0} y={-fs * 0.7} width={fs * 3} height={fs * 1.4} rx={fs * 0.3} fill="#E5484D" /><text x={fs * 1.5} y={fs * 0.35} textAnchor="middle" fill="#FFFFFF" style={{ font: `900 ${fs}px ${FONT}` }}>LIVE</text>
          <rect x={fs * 3.3} y={-fs * 0.7} width={fs * 4.2} height={fs * 1.4} rx={fs * 0.3} fill="rgba(0,0,0,0.5)" /><text x={fs * 5.4} y={fs * 0.35} textAnchor="middle" fill="#FFFFFF" style={{ font: `800 ${fs}px ${FONT}` }}>{`\u25C9 ${((f.viewers ?? 1200) + Math.floor(t * 37)).toLocaleString("en-US")}`}</text></g>
        {msgs.slice(0, vis).slice(-6).reverse().map((msg, i) => { const age = t - (Math.min(vis, msgs.length) - 1 - i) * 0.6, a = clamp01(age / 0.2) * (1 - i * 0.12);
          return <g key={msg.text + i} opacity={a} transform={`translate(${cx},${h - m * 2.2 - i * lh - (1 - easeOutCubic(clamp01(age / 0.25))) * lh * 0.5})`}>
            <text x={0} y={0} style={{ font: `800 ${cfs}px ${FONT}` }} fill={cols[(i + msgs.length) % cols.length]}>{msg.who ?? "viewer"}<tspan fill="#FFFFFF" style={{ font: `600 ${cfs}px ${FONT}` }}>{"  " + msg.text}</tspan></text></g>; })}
        {Array.from({ length: 6 }, (_, i) => { const ph = ((t * 0.7 + i / 6) % 1), x = w - m * 2.2 + Math.sin(t * 3 + i) * u * 0.02, y = h - m * 2 - ph * h * 0.35, s = fs * (0.7 + 0.4 * hash(i));
          return <path key={"h" + i} d={`M ${x} ${y + s * 0.35} C ${x - s} ${y - s * 0.3} ${x - s * 0.4} ${y - s} ${x} ${y - s * 0.4} C ${x + s * 0.4} ${y - s} ${x + s} ${y - s * 0.3} ${x} ${y + s * 0.35} Z`} fill={i % 2 ? "#F2789F" : "#E5484D"} opacity={(1 - ph) * 0.9} />; })}
      </svg>; }
    case "glass": // the camera sits behind glass: two soft diagonal reflection bands, fingerprints/smudges, a faint tint
      return <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
        <defs><linearGradient id="glassBand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#FFFFFF" stopOpacity={0} /><stop offset="0.5" stopColor="#FFFFFF" stopOpacity={0.28} /><stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></linearGradient>
          <radialGradient id="smudge"><stop offset="0" stopColor="#FFFFFF" stopOpacity={0.16} /><stop offset="1" stopColor="#FFFFFF" stopOpacity={0} /></radialGradient></defs>
        <rect width={w} height={h} fill="#BFE3E6" opacity={0.08} />
        {[0, 1].map((i) => { const x = w * (0.15 + 0.45 * i) + t * w * 0.01; return <rect key={i} x={x} y={-h * 0.2} width={w * (i ? 0.06 : 0.14)} height={h * 1.4} fill="url(#glassBand)" transform={`rotate(18 ${x} ${h / 2})`} />; })}
        {Array.from({ length: 5 }, (_, i) => <ellipse key={i} cx={hash(i * 3.1) * w} cy={hash(i * 5.7) * h} rx={u * (0.03 + 0.03 * hash(i))} ry={u * (0.02 + 0.02 * hash(i + 1))} fill="url(#smudge)" />)}
        <rect x={sw} y={sw} width={w - 2 * sw} height={h - 2 * sw} fill="none" stroke="#E8F6F6" strokeOpacity={0.35} strokeWidth={sw * 2} />
      </svg>;
    case "mesh": { const c = u * 0.045; // chain-link fence between camera and subject (foreground layer)
      return <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
        <defs><pattern id="meshP" width={c} height={c} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d={`M 0 0 H ${c} M 0 0 V ${c}`} stroke="#D9DEE2" strokeWidth={Math.max(1.5, u * 0.0028)} opacity={0.85} /></pattern></defs>
        <rect width={w} height={h} fill="url(#meshP)" /></svg>; }
  }
};

// speech / translation card anchored above a speaker: tag pill (label), optional small original line, bold main line, tail
export const SpeechCard: React.FC<{ x: number; y: number; t: number; w: number; h: number; label?: string; tagColor?: string; small?: string; text: string }> = ({ x, y, t, w, h, label, tagColor = "#E5484D", small, text }) => {
  if (t < 0) return null; const port = h > w, fs = Math.round(port ? w * 0.042 : h * 0.036), s = easeOutBack(clamp01(t / 0.18)), cw = Math.min(w * 0.82, fs * Math.max(text.length * 0.56, (small ?? "").length * 0.5, 8) + fs * 1.6);
  const left = Math.min(w - cw - fs, Math.max(fs, x - cw * 0.35)), top = Math.max(fs * 2.5, y - fs * (small ? 5.4 : 4.2));
  return <div style={{ position: "absolute", left, top, width: cw, transform: `scale(${s})`, transformOrigin: `${x - left}px 110%`, background: "#FFFFFF", border: `${Math.max(2, fs * 0.08)}px solid ${INK}`, borderRadius: fs * 0.45, padding: `${fs * 0.35}px ${fs * 0.55}px`, boxShadow: `0 ${fs * 0.12}px 0 rgba(22,34,59,0.25)` }}>
    {label ? <div style={{ position: "absolute", top: -fs * 0.75, left: fs * 0.4, background: INK, color: CREAM, borderRadius: fs * 0.3, padding: `${fs * 0.08}px ${fs * 0.35}px`, font: `800 ${Math.round(fs * 0.6)}px ${FONT}`, letterSpacing: 1, display: "flex", alignItems: "center", gap: fs * 0.25 }}>
      <span style={{ width: fs * 0.45, height: fs * 0.32, background: tagColor, borderRadius: 2, display: "inline-block" }} />{label}</div> : null}
    {small ? <div style={{ font: `500 ${Math.round(fs * 0.66)}px ${FONT}`, color: "#5A6478", marginTop: fs * 0.15 }}>{small}</div> : null}
    <div style={{ font: `800 ${fs}px ${FONT}`, color: INK, lineHeight: 1.2, marginTop: fs * 0.1, background: small ? "#EEF2FA" : "none", borderRadius: fs * 0.25, padding: small ? `${fs * 0.1}px ${fs * 0.25}px` : 0 }}>{text}</div>
    <div style={{ position: "absolute", left: Math.min(cw - fs * 1.4, Math.max(fs * 0.6, x - left - fs * 0.4)), bottom: -fs * 0.62, width: 0, height: 0, borderLeft: `${fs * 0.42}px solid transparent`, borderRight: `${fs * 0.42}px solid transparent`, borderTop: `${fs * 0.62}px solid ${INK}` }} />
  </div>;
};

// ---------- transitions (overlay half; the camera half is camera.ts whipOut / whipIn / punchIn) ----------
export type TransitionKind = "cut" | "whip" | "zoom" | "flash" | "dip" | "melt"; // melt = both shots go on moving while one turns into the other (flow3.ts, drawn by the Stage)
export const TransitionFX: React.FC<{ kind: TransitionKind; u: number; dir?: number; w: number; h: number; color?: string }> = ({ kind, u, dir = 1, w, h, color = "#F3E6CF" }) => {
  if (kind === "cut" || kind === "melt" || u <= 0 || u >= 1) return null; const p = Math.sin(Math.PI * u); // 0 -> 1 -> 0 across the cut
  if (kind === "flash") return <AbsoluteFill style={{ background: "#FFFFFF", opacity: p * 0.9 }} />;
  if (kind === "dip") return <AbsoluteFill style={{ background: "#05070D", opacity: p }} />;
  if (kind === "whip") return <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
    <rect width={w} height={h} fill={color} opacity={p * 0.55} />
    {Array.from({ length: 18 }, (_, i) => { const y = hash(i * 3.7) * h, hh = h * (0.01 + 0.05 * hash(i * 1.9)), x = ((u * 2.2 + hash(i)) % 1.4 - 0.2) * w * dir;
      return <rect key={i} x={dir > 0 ? x - w * 0.6 : w + x - w * 0.4} y={y} width={w * (0.4 + 0.5 * hash(i * 5.3))} height={hh} rx={hh / 2} fill={i % 3 ? "#FFFFFF" : color} opacity={p * 0.7} />; })}</svg>;
  return <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>{Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2 + hash(i), r0 = Math.hypot(w, h) * (0.18 + 0.25 * (1 - p)), r1 = r0 + Math.hypot(w, h) * 0.3 * p;
    return <line key={i} x1={w / 2 + Math.cos(a) * r0} y1={h / 2 + Math.sin(a) * r0} x2={w / 2 + Math.cos(a) * r1} y2={h / 2 + Math.sin(a) * r1} stroke="#FFFFFF" strokeWidth={Math.max(2, w * 0.004)} strokeLinecap="round" opacity={p * 0.75} />; })}</svg>;
};
