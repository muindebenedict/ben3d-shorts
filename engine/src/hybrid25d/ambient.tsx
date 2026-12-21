// Hybrid25D v2 ambient FX: screen-space SVG layers, pure functions of t (deterministic, no WebGL, no CSS filters).
// Three depth layers each (far = small, slow, faint; near = big, fast, strong) so the FX reads as volume, not a sticker.
// rain (streaks + ground splashes), bubbles (rise + wobble), silt (slow drifting specks), biolum (glowing trails),
// fish (a flocking school along a path), motes (warm dust in a light shaft).
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { hash, clamp01 } from "./motion";

export type AmbientKind = "rain" | "bubbles" | "silt" | "biolum" | "fish" | "motes";
export type AmbientSpec = { kind: AmbientKind; t0?: number; t1?: number; density?: number; seed?: number; color?: string; wind?: number;
  path?: [number, number][]; speed?: number; count?: number }; // fish: screen-fraction path points, seconds per pass
const LAYERS = [{ z: 0.45, a: 0.35 }, { z: 0.75, a: 0.6 }, { z: 1.1, a: 0.9 }];
const fr = (x: number) => x - Math.floor(x);

const Rain: React.FC<{ t: number; w: number; h: number; s: AmbientSpec }> = ({ t, w, h, s }) => {
  // perf: one <path> per depth layer + one for splashes (4 nodes instead of ~170; measured +19 % frame time as lines)
  const n = Math.round(46 * (s.density ?? 1)), wind = s.wind ?? 0.12, col = s.color ?? "#DDE8EE", sd = s.seed ?? 1, f1 = (v: number) => v.toFixed(1);
  const layers = LAYERS.map((L, li) => { let d = "";
    for (let i = 0; i < n * (li + 1) / 2; i++) {
      const k = sd * 31 + li * 977 + i, len = h * 0.045 * L.z * (0.7 + 0.6 * hash(k + 0.3)), sp = h * 2.6 * L.z, y = fr(hash(k) + (t * sp) / (h + len)) * (h + len) - len;
      const x = fr(hash(k + 7.7) + (wind * t * sp) / w) * (w + 40) - 20;
      d += `M${f1(x)} ${f1(y)}L${f1(x - wind * len)} ${f1(y + len)}`; }
    return <path key={li} d={d} stroke={col} strokeWidth={Math.max(1, w * 0.0016 * L.z)} strokeLinecap="round" fill="none" opacity={L.a * 0.55} />; });
  // splashes: rings grouped into 3 fade buckets (opacity per bucket instead of per ring)
  const buckets = ["", "", ""];
  for (let i = 0; i < Math.round(14 * (s.density ?? 1)); i++) { const per = 0.32, ph = fr(t / per + hash(sd + i * 3.1)), cyc = Math.floor(t / per + hash(sd + i * 3.1));
    const x = hash(sd * 5 + i * 13.7 + cyc * 1.3) * w, y = h * (0.78 + 0.2 * hash(sd + i * 2.2 + cyc * 0.7)), r = w * 0.012 * (0.4 + ph), ry = r * 0.28;
    buckets[Math.min(2, Math.floor(ph * 3))] += `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(ry)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(ry)} 0 1 0 ${f1(-2 * r)} 0`; }
  return <g>{layers}{buckets.map((d, j) => d ? <path key={"s" + j} d={d} fill="none" stroke={col} strokeWidth={Math.max(1, w * 0.0014)} opacity={0.6 * (1 - (j + 0.5) / 3)} /> : null)}</g>;
};

// perf prototype (fxMode "gl"): the same streaks + splash rings as clip-space triangles inside the existing WebGL pass
// (like GradeQuad; DoubleSide: the pixel->clip Y flip reverses winding). No extra full-frame DOM/SVG layer to rasterize and composite. Drawn after the grade, so it matches the
// ungraded SVG rain. Same counts, lengths, speeds, wind, widths and alphas as <Rain>.
const rainVert = `attribute float alpha; varying float va; void main(){ va = alpha; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const rainFrag = `uniform vec3 col; varying float va; void main(){ gl_FragColor = vec4(col, va); }`;
export const RainGL: React.FC<{ t: number; w: number; h: number; s: AmbientSpec; fade?: number }> = ({ t, w, h, s, fade = 1 }) => {
  const col = s.color ?? "#DDE8EE";
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: rainVert, fragmentShader: rainFrag, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
    uniforms: { col: { value: new THREE.Color(col).convertLinearToSRGB() } } }), [col]);
  const geo = useMemo(() => {
    const P: number[] = [], A: number[] = [], X = (x: number) => (x / w) * 2 - 1, Y = (y: number) => 1 - (y / h) * 2;
    const seg = (x0: number, y0: number, x1: number, y1: number, wd: number, a: number) => { const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = (-dy / L) * wd / 2, ny = (dx / L) * wd / 2;
      const q = [[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]]; for (const i of [0, 1, 2, 0, 2, 3]) { P.push(X(q[i][0]), Y(q[i][1]), 0); A.push(a * fade); } };
    const n = Math.round(46 * (s.density ?? 1)), wind = s.wind ?? 0.12, sd = s.seed ?? 1;
    LAYERS.forEach((L, li) => { const wd = Math.max(1, w * 0.0016 * L.z);
      for (let i = 0; i < n * (li + 1) / 2; i++) { const k = sd * 31 + li * 977 + i, len = h * 0.045 * L.z * (0.7 + 0.6 * hash(k + 0.3)), sp = h * 2.6 * L.z, y = fr(hash(k) + (t * sp) / (h + len)) * (h + len) - len;
        const x = fr(hash(k + 7.7) + (wind * t * sp) / w) * (w + 40) - 20; seg(x, y, x - wind * len, y + len, wd, L.a * 0.55); } });
    const ws = Math.max(1, w * 0.0014);
    for (let i = 0; i < Math.round(14 * (s.density ?? 1)); i++) { const per = 0.32, ph = fr(t / per + hash(sd + i * 3.1)), cyc = Math.floor(t / per + hash(sd + i * 3.1));
      const x = hash(sd * 5 + i * 13.7 + cyc * 1.3) * w, y = h * (0.78 + 0.2 * hash(sd + i * 2.2 + cyc * 0.7)), r = w * 0.012 * (0.4 + ph), ry = r * 0.28, a = 0.6 * (1 - (Math.min(2, Math.floor(ph * 3)) + 0.5) / 3);
      for (let j = 0; j < 16; j++) { const u0 = (j / 16) * 6.2832, u1 = ((j + 1) / 16) * 6.2832; seg(x + r * Math.cos(u0), y + ry * Math.sin(u0), x + r * Math.cos(u1), y + ry * Math.sin(u1), ws, a); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("alpha", new THREE.Float32BufferAttribute(A, 1)); return g;
  }, [t, w, h, s, fade]);
  useLayoutEffect(() => () => geo.dispose(), [geo]);
  return <mesh frustumCulled={false} renderOrder={10001} geometry={geo} material={mat} />;
};
/** fade-in/out of an ambient spec at time t (shared by the SVG and GL paths) */
export const fxFade = (s: AmbientSpec, t: number) => (s.t0 !== undefined && t < s.t0) || (s.t1 !== undefined && t > s.t1) ? 0
  : Math.min(1, s.t0 !== undefined ? (t - s.t0) / 0.3 : 1, s.t1 !== undefined ? (s.t1 - t) / 0.3 : 1);
const Bubbles: React.FC<{ t: number; w: number; h: number; s: AmbientSpec }> = ({ t, w, h, s }) => {
  const n = Math.round(10 * (s.density ?? 1)), col = s.color ?? "#D8F4FF", sd = s.seed ?? 2, out: React.ReactNode[] = [];
  LAYERS.forEach((L, li) => { for (let i = 0; i < n; i++) {
    const k = sd * 17 + li * 311 + i, r = w * 0.008 * L.z * (0.6 + hash(k) * 1.2), sp = h * 0.22 * L.z * (0.7 + 0.6 * hash(k + 1)), y = h + r - fr(hash(k + 2) + (t * sp) / (h + 2 * r)) * (h + 2 * r);
    const x = hash(k + 3) * w + Math.sin(t * (1.6 + hash(k + 4)) + k) * w * 0.012 * L.z;
    out.push(<g key={`${li}-${i}`} opacity={L.a}><circle cx={x} cy={y} r={r} fill={col} fillOpacity={0.12} stroke={col} strokeWidth={Math.max(1, r * 0.18)} />
      <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.22} fill="#FFFFFF" opacity={0.85} /></g>); } });
  return <g>{out}</g>;
};
const Silt: React.FC<{ t: number; w: number; h: number; s: AmbientSpec }> = ({ t, w, h, s }) => {
  const n = Math.round(40 * (s.density ?? 1)), col = s.color ?? "#9FB6E8", sd = s.seed ?? 3;
  return <g>{Array.from({ length: n }, (_, i) => { const L = LAYERS[i % 3], k = sd * 13 + i, x = fr(hash(k) + t * 0.012 * L.z + 0.01 * Math.sin(t * 0.7 + k)) * w, y = fr(hash(k + 1) + t * 0.006 * L.z + 0.008 * Math.sin(t * 0.5 + k * 2)) * h;
    return <circle key={i} cx={x} cy={y} r={Math.max(0.8, w * 0.0022 * L.z * (0.5 + hash(k + 2)))} fill={col} opacity={L.a * 0.45 * (0.5 + 0.5 * Math.sin(t * 1.3 + k))} />; })}</g>;
};
const BioTrails: React.FC<{ t: number; w: number; h: number; s: AmbientSpec; id: string }> = ({ t, w, h, s, id }) => {
  const n = Math.round(7 * (s.density ?? 1)), col = s.color ?? "#7FE6FF", sd = s.seed ?? 4;
  const at = (k: number, tt: number): [number, number] => [w * (0.5 + 0.42 * Math.sin(tt * (0.21 + 0.1 * hash(k)) + 6.28 * hash(k + 1))), h * (0.5 + 0.4 * Math.sin(tt * (0.17 + 0.08 * hash(k + 2)) + 6.28 * hash(k + 3)))];
  return <g style={{ mixBlendMode: "screen" }}>
    <defs><radialGradient id={id}><stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.95} /><stop offset="25%" stopColor={col} stopOpacity={0.8} /><stop offset="100%" stopColor={col} stopOpacity={0} /></radialGradient></defs>
    {Array.from({ length: n }, (_, i) => { const k = sd * 7 + i, R = w * (0.018 + 0.016 * hash(k + 5)), pulse = 0.7 + 0.3 * Math.sin(t * 3 + k);
      return <g key={i}>{Array.from({ length: 9 }, (_, j) => { const [x, y] = at(k, t - j * 0.09), a = (1 - j / 9) * pulse; return <circle key={j} cx={x} cy={y} r={R * (j ? 0.32 : 1) * (1 - j * 0.06)} fill={`url(#${id})`} opacity={a} />; })}</g>; })}
  </g>;
};
const Fish: React.FC<{ t: number; w: number; h: number; s: AmbientSpec }> = ({ t, w, h, s }) => {
  const P = s.path ?? [[-0.1, 0.45], [0.35, 0.38], [0.7, 0.5], [1.1, 0.42]], per = s.speed ?? 6, n = s.count ?? 24, col = s.color ?? "#CFE6FF", sd = s.seed ?? 5;
  const along = (u: number): [number, number] => { const q = clamp01(u) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(q)), f = q - i, a = P[i], b = P[i + 1], sm = f * f * (3 - 2 * f); return [(a[0] + (b[0] - a[0]) * sm) * w, (a[1] + (b[1] - a[1]) * sm) * h]; };
  return <g>{Array.from({ length: n }, (_, i) => {
    const lag = i * 0.035 + hash(sd + i) * 0.05, u = fr(t / per) - lag; if (u < 0 || u > 1) return null;  // followers trail the leader: the school bends through turns
    const [cx, cy] = along(u), [nx, ny] = along(u + 0.01), ang = Math.atan2(ny - cy, nx - cx), breath = 1 + 0.25 * Math.sin(t * 1.4 + i);
    const ox = (hash(sd * 3 + i) - 0.5) * w * 0.09 * breath, oy = (hash(sd * 5 + i) - 0.5) * h * 0.07 * breath, L = w * (0.016 + 0.008 * hash(i + sd)), wig = Math.sin(t * 14 + i) * 0.25;
    const x = cx + ox, y = cy + oy;
    return <g key={i} transform={`translate(${x},${y}) rotate(${(ang * 180) / Math.PI})`} opacity={0.75 + 0.25 * hash(i)}>
      <path d={`M ${L * 0.5} 0 Q 0 ${-L * 0.28} ${-L * 0.45} 0 Q 0 ${L * 0.28} ${L * 0.5} 0 Z M ${-L * 0.4} 0 L ${-L * 0.78} ${-L * (0.22 + wig * 0.2)} L ${-L * 0.72} ${L * (0.22 - wig * 0.2)} Z`} fill={col} />
      <circle cx={L * 0.28} cy={-L * 0.05} r={L * 0.05} fill="#0A1430" /></g>; })}</g>;
};
const Motes: React.FC<{ t: number; w: number; h: number; s: AmbientSpec }> = ({ t, w, h, s }) => {
  const n = Math.round(26 * (s.density ?? 1)), col = s.color ?? "#FFE6B8", sd = s.seed ?? 6;
  return <g>{Array.from({ length: n }, (_, i) => { const L = LAYERS[i % 3], k = sd * 19 + i, x = fr(hash(k) + 0.02 * Math.sin(t * 0.4 + k) + t * 0.004) * w, y = fr(hash(k + 1) - t * 0.01 * L.z + 0.015 * Math.sin(t * 0.6 + k)) * h;
    return <circle key={i} cx={x} cy={y} r={Math.max(1, w * 0.0026 * L.z)} fill={col} opacity={L.a * 0.6 * (0.55 + 0.45 * Math.sin(t * 2 + k))} />; })}</g>;
};
export const AmbientFX: React.FC<{ specs: AmbientSpec[]; t: number; w: number; h: number}> = ({ specs, t, w, h }) => (
  <svg width={w} height={h} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    {specs.map((s, i) => { if ((s.t0 !== undefined && t < s.t0) || (s.t1 !== undefined && t > s.t1)) return null;
      const fade = Math.min(1, s.t0 !== undefined ? (t - s.t0) / 0.3 : 1, s.t1 !== undefined ? (s.t1 - t) / 0.3 : 1);
      const el = s.kind === "rain" ? <Rain t={t} w={w} h={h} s={s} /> : s.kind === "bubbles" ? <Bubbles t={t} w={w} h={h} s={s} /> : s.kind === "silt" ? <Silt t={t} w={w} h={h} s={s} />
        : s.kind === "biolum" ? <BioTrails t={t} w={w} h={h} s={s} id={`bio${i}`} /> : s.kind === "fish" ? <Fish t={t} w={w} h={h} s={s} /> : <Motes t={t} w={w} h={h} s={s} />;
      return <g key={i} opacity={fade}>{el}</g>; })}
  </svg>
);
