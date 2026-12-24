// Reusable 3D hero items for episodes (registry.ts): "volcano" (volcano.tsx), "book_tower" (instanced
// exercise books, stacked -> analytic collapse), "sprite" (inked 2D art on a billboard), "crowd" (cached background
// silhouettes), "suds" (soapy floor). All motion is a pure function of t; geometry / textures are built once.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { registerItem, ItemProps, ItemPath } from "./registry";
import { pathAt, resolveActor, ActorTrack } from "./performance";
import type { V3 } from "./runtime";
import { INK } from "./palette";
import { SetBatch, paint } from "./sets/kit3d";
import { SetMeshes } from "./sets/SetMeshes";
import { mat, tex, TT } from "./sets/school/look";
import { moped } from "./sets/school/vehicles";
import { sign } from "./sets/school/common";
import { ART } from "./parts/school";
import { castOf } from "./roles";
import { drawCharacter, canvasOf } from "./rig2d";
import { CANVAS_W } from "./metrics";
import { planeOf } from "./Puppet3D";
import { Volcano } from "./volcano";
import { clamp01, easeOutCubic, hash, lerp, smooth, STRIDE_F } from "./motion";
import { CROWD_POSES, CrowdEntry } from "./characters";
import { STYLE } from "./style";

const GEO = new Map<string, THREE.BufferGeometry>();
const geo = (k: string, f: () => THREE.BufferGeometry) => { let g = GEO.get(k); if (!g) { g = f(); GEO.set(k, g); } return g; };
const box = (s: V3, p: V3) => new THREE.BoxGeometry(...s).translate(...p);
let blobT: THREE.CanvasTexture | null = null;
const blob = () => {
  if (blobT) return blobT; const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d")!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(30,19,11,0.9)"); g.addColorStop(0.55, "rgba(30,19,11,0.62)"); g.addColorStop(1, "rgba(30,19,11,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); blobT = new THREE.CanvasTexture(cv); return blobT;
};
const Shadow: React.FC<{ p: V3; w: number; d: number; o: number }> = ({ p, w, d, o }) => (
  <mesh position={[p[0], p[1] + 0.012, p[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}><planeGeometry args={[w, d]} />
    <meshBasicMaterial map={blob()} transparent opacity={Math.min(1, o)} depthWrite={false} polygonOffset polygonOffsetFactor={-4} toneMapped={false} /></mesh>);

// ---------- exercise-book tower ----------
export const BOOK = { w: 0.36, h: 0.052, d: 0.27 };
const BCOL = ["#D9594C", "#3F7FBF", "#E8B23E", "#5B9A62", "#8D6BB5", "#DD8142", "#2E8C86"];
const pageTex = () => tex("pages", 256, 64, (c, _b, W, H) => { c.fillStyle = "#FFF8E8"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 4) { c.fillStyle = hash(y * 1.7) > 0.5 ? "rgba(150,120,90,0.30)" : "rgba(120,100,120,0.16)"; c.fillRect(0, y, W, 1.6); } }, { bump: false });
const Books: React.FC<ItemProps> = ({ it, t, shadow }) => { // it: at, rows, hit (s, collapse time), dir, late (s, last book flops), win {path, rx, ry, t1}: during the blast the books fan out around this window (face + feet stay readable)
  const [ax, ay, az] = it.at as V3, rows: number = it.rows ?? 25, hit: number = it.hit ?? 1e9, dir: number = it.dir ?? 1, late: number = it.late ?? hit + 0.9, n = rows * 4;
  const cover = geo("bcover", () => mergeGeometries([box([BOOK.w, 0.008, BOOK.d], [0, BOOK.h / 2 - 0.004, 0]), box([BOOK.w, 0.008, BOOK.d], [0, -BOOK.h / 2 + 0.004, 0]), box([0.012, BOOK.h, BOOK.d], [-BOOK.w / 2 + 0.006, 0, 0])])!);
  const pages = geo("bpages", () => box([BOOK.w - 0.02, BOOK.h - 0.016, BOOK.d - 0.02], [-0.002, 0, 0]));
  const r0 = useRef<THREE.InstancedMesh>(null), r1 = useRef<THREE.InstancedMesh>(null);
  const mats = useMemo(() => [mat("#ffffff", { t: TT.plaster("#ffffff"), bump: 0.8, gloss: 22 }), mat("#ffffff", { t: pageTex() })], []);
  useLayoutEffect(() => { const m = r0.current; if (!m) return; const c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(BCOL[Math.floor(hash(i * 1.7 + 3) * 7)])); if (m.instanceColor) m.instanceColor.needsUpdate = true; }, [n]);
  useLayoutEffect(() => {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), refs = [r0, r1], win = it.win as { path: ItemPath; rx: number; ry: number; t1: number } | undefined, wq = win && t > hit ? smooth((t - hit) / 0.07) * (1 - smooth((t - hit - win.t1) / 0.4)) : 0, wc = win ? pathAt(win.path, t) : ([0, 0, 0] as V3);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 4), q = i % 4, h = (k: number) => hash(i * 3.17 + k * 11.3), last = i === n - 1, sway = 0.012 * Math.sin(row * 0.55) + 0.02 * Math.sin(row * 0.21 + 1);
      const p0: V3 = [ax + (q % 2 ? 0.19 : -0.19) + sway + 0.018 * (h(1) - 0.5), ay + BOOK.h * (row + 0.5), az + (q > 1 ? 0.145 : -0.145) + 0.02 * (h(2) - 0.5)];
      const a = 6.283 * h(4), R = 1.5 * Math.sqrt(h(5)), mound = Math.max(0, 0.62 * (1 - R / 1.35)); // rest: a mound thrown along the hit direction
      const p1: V3 = last ? [ax + dir * 1.25, ay + 0.03, az + 0.75] : [ax + dir * 0.45 + Math.cos(a) * R * 1.05, ay + BOOK.h / 2 + mound * (0.25 + 0.75 * h(6)), az + Math.sin(a) * R * 0.62];
      const t0 = last ? late : hit + 0.1 * h(7) + 0.1 * (1 - row / rows), D = last ? 0.42 : 0.42 + 0.4 * h(8), u = clamp01((t - t0) / D), e = easeOutCubic(u), top = last ? 0.15 : 0.35 + 0.75 * h(9) * (0.4 + row / rows);
      const w0: V3 = last && t > hit ? [ax + dir * 0.75, ay + 0.6, az + 0.3] : p0, m = lerp(u, e, 0.5);
      P.set(lerp(w0[0], p1[0], m), lerp(w0[1], p1[1], u * u) + 4 * top * u * (1 - u) * (1 - u * 0.4), lerp(w0[2], p1[2], m));
      if (wq > 0) { const X = (P.x - wc[0]) / win!.rx, Y = (P.y - wc[1]) / win!.ry, d = Math.hypot(X, Y) || 1e-3; if (d < 2) { const q = lerp(d, 1.02 + d * 0.49 + 0.16 * h(14), wq), b0 = Math.atan2(Y, X) + 0.5 * (h(15) - 0.5) * wq; P.x = wc[0] + Math.cos(b0) * q * win!.rx; P.y = Math.max(ay + 0.05, wc[1] + Math.sin(b0) * q * win!.ry); P.z += (h(16) - 0.35) * 0.9 * wq; } }
      const flip = last ? Math.PI : (h(10) > 0.5 ? 2 * Math.PI : 0) + (h(10) > 0.25 ? Math.PI : 0), rough = mound > 0.05 ? 1 : 0.06;
      E.set(last ? 0 : 0.55 * (h(11) - 0.5) * rough * u, 0.16 * (h(3) - 0.5) + 3 * (h(12) - 0.5) * e, -dir * flip * e + (last ? 0 : 0.5 * (h(13) - 0.5) * rough * u) + 2.4 * (h(17) - 0.5) * wq);
      Q.setFromEuler(E); M.compose(P, Q, one); for (const r of refs) r.current?.setMatrixAt(i, M);
    }
    for (const r of refs) if (r.current) r.current.instanceMatrix.needsUpdate = true;
  });
  return <><Shadow p={[ax + (t > hit ? dir * 0.45 : 0.1), ay, az]} w={t > hit ? 3.8 : 1.3} d={t > hit ? 2.3 : 1.0} o={shadow * (t > hit ? 0.8 : 1.2)} />
    <instancedMesh ref={r0} args={[cover, mats[0], n]} frustumCulled={false} /><instancedMesh ref={r1} args={[pages, mats[1], n]} frustumCulled={false} /></>;
};

// ---------- 2D art billboard ----------
const STEX = new Map<string, THREE.CanvasTexture>();
const canvasTex = (k: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  let x = STEX.get(k); if (x) return x; const cv = document.createElement("canvas"); cv.width = Math.round(w); cv.height = Math.round(h); draw(cv.getContext("2d")!);
  x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; STEX.set(k, x); return x; };
const Billboard: React.FC<{ tex: THREE.Texture; p: V3; w: number; h: number; dy?: number; flip?: boolean; roll?: number; tint: string; sq?: number; order?: number }> = ({ tex, p, w, h, dy = 0, flip, roll = 0, tint, sq = 1, order = 10 }) => {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => { g.current?.rotation.set(0, Math.atan2(camera.position.x - p[0], camera.position.z - p[2]), roll); });
  return <group ref={g} position={p}><mesh position={[0, (h / 2 + dy) * sq, 0]} scale={[(flip ? -1 : 1) / Math.sqrt(sq), sq, 1]} renderOrder={order}><planeGeometry args={[w, h]} />
    <meshBasicMaterial map={tex} transparent alphaTest={0.004} depthWrite={false} side={THREE.DoubleSide} color={tint} toneMapped={false} fog={false} /></mesh></group>;
};
const num = (ks: { t: number; v: number }[] | undefined, t: number, d: number) => { if (!ks) return d; let v = ks[0].v; for (let i = 0; i < ks.length - 1; i++) if (t >= ks[i].t) v = lerp(ks[i].v, ks[i + 1].v, smooth((t - ks[i].t) / (ks[i + 1].t - ks[i].t))); return v; };
const Sprite: React.FC<ItemProps> = ({ it, t, tint, shadow }) => { // it: art, path, k (scale), flip, fps (frame loops), roll / sq [{t,v}], order, noShadow, floor, t0
  const A = ART[it.art], px = 1.6, f = A.frames ? Math.floor(t * (it.fps ?? 5)) % A.frames : 0, tex = canvasTex(`${INK}${it.art}${f}`, A.w * px, A.h * px, (c) => { c.scale(px, px); A.draw(c, f); });
  if (it.t0 !== undefined && t < it.t0) return null;
  const p = pathAt(it.path!, t), h = A.m * (it.k ?? 1), w = (h * A.w) / A.h, fl: number = it.floor ?? p[1], up = Math.max(0, p[1] - fl);
  return <>{it.noShadow ? null : <Shadow p={[p[0], fl, p[2]]} w={w * 1.05} d={w * 0.42} o={shadow * 1.5 * Math.max(0.2, 1 - up)} />}
    <Billboard tex={tex} p={p} w={w} h={h} dy={-0.012 * h} flip={it.flip} roll={num(it.roll, t, 0)} sq={num(it.sq, t, 1)} tint={tint} order={it.order ?? 10} /></>;
};

// ---------- background silhouettes ----------
type Sil = { seed: number; pose?: "stand" | "run" | "scared" | "wave"; path: { t: number; p: V3 }[]; flip?: boolean; col?: string };
const silTex = (s: Sil, ph: number, col: string) => {
  const def = castOf(`extra_${s.seed}`), { h } = canvasOf(def), q = 0.5, run = s.pose === "run";
  return canvasTex(`${INK}sil${s.seed}|${s.pose}|${ph}|${col}`, CANVAS_W * q, h * q, (c) => {
    const tr: ActorTrack = { id: `extra_${s.seed}`, mode: run ? "run" : "stand", path: run ? [{ t: 0, p: [0, 0, 0] }, { t: 9, p: [27, 0, 0] }] : [{ t: 0, p: [0, 0, 0] }], breathe: false,
      keys: [{ t: 0, view: "three_quarter", facing: 1, expr: s.pose === "scared" || run ? "shock" : "calm", arms: s.pose === "scared" ? "head_grab" : s.pose === "wave" ? "wave" : "relaxed" }] };
    const st = resolveActor(tr, 1 + ph * (14 / 30 / 4), { scale: def.scale, hipY: def.P.hipY, leg: def.P.thigh + def.P.shin });
    c.scale(q, q); drawCharacter(c, def.canvasW ? { ...def, canvasW: undefined } : def, st.pose); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; c.globalAlpha = 0.88; c.fillStyle = col; c.fillRect(0, 0, CANVAS_W, h); });
};
// coloured crowd people (characters.ts presets): every person + pose + phase is drawn ONCE into a texture, then it is one quad
// and one floor shadow per frame. it: list (CrowdEntry[]), q (texture scale), soft (blur in canvas px, default for the list),
// haze (0..1 air colour over far people), order. Entry: soft, shadow (0 = none, e.g. seated), v (which arms / face variant).
const WAVE_N = 10, waving = (e: CrowdEntry) => { const V = CROWD_POSES[e.pose].vars; return !!STYLE.hands && V[(e.v ?? 0) % V.length].arms === "wave"; }; // a background person who greets: ten drawings of one wave
const crowdTex = (e: CrowdEntry, ph: number, flip: boolean, blink: boolean, q: number, soft: number, haze: number) => {
  const def = castOf(e.who), { h } = canvasOf(def), P = CROWD_POSES[e.pose], v = P.vars[(e.v ?? 0) % P.vars.length], mode = P.mode ?? "stand";
  return canvasTex(`${INK}${STYLE.polish ?? 0}who${e.who}|${e.pose}|${(e.v ?? 0) % P.vars.length}|${ph}|${flip ? 1 : 0}${blink ? 1 : 0}|${q}|${soft}|${haze}`, CANVAS_W * q, h * q, (out) => {
    const go = mode === "run" ? 3 : 1.35, tr: ActorTrack = { id: e.who, mode, breathe: false, calm: true, back: P.back, prop: v.prop, ...(waving(e) ? { wavePh: ph / WAVE_N } : {}), blinks: blink ? [0.9333] : [], path: mode === "stand" ? [{ t: 0, p: [0, 0, 0] }] : [{ t: 0, p: [0, 0, 0] }, { t: 9, p: [go * (flip ? -9 : 9), 0, 0] }],
      keys: [{ t: 0, view: v.view ?? "three_quarter", facing: flip ? -1 : 1, expr: v.expr, arms: v.arms, stance: P.stance, look: v.look, tilt: v.tilt }] };
    const st = resolveActor(tr, 1 + (mode === "stand" ? 0 : (ph * STRIDE_F[mode]) / 30 / P.frames), { scale: def.scale, hipY: def.P.hipY, leg: def.P.thigh + def.P.shin });
    const cv = document.createElement("canvas"); cv.width = out.canvas.width; cv.height = out.canvas.height; const c = cv.getContext("2d")!; c.scale(q, q); drawCharacter(c, def.canvasW ? { ...def, canvasW: undefined } : def, st.pose);
    if (soft > 0) out.filter = `blur(${soft * q}px)`; out.drawImage(cv, 0, 0); out.filter = "none"; if (haze > 0) { out.globalCompositeOperation = "source-atop"; out.globalAlpha = haze; out.fillStyle = "#EADFC8"; out.fillRect(0, 0, cv.width, cv.height); } });
};
const Person: React.FC<{ e: CrowdEntry; i: number; it: ItemProps["it"]; t: number; shadow: number; tint: string }> = ({ e, i, it, t, shadow, tint }) => {
  const def = castOf(e.who), pl = planeOf(def), P = CROWD_POSES[e.pose], p = pathAt(e.path, t), b = pathAt(e.path, t + 0.05), mov = Math.hypot(b[0] - p[0], b[2] - p[2]) > 1e-3, seed = hash(i * 3.7 + (e.v ?? 0) * 1.3), sh = (e.shadow ?? (P.stance === "sit_edge" ? 0 : 1)) * shadow, k = def.scale;
  const ph = P.frames > 1 ? Math.floor(Math.max(0, t) * (30 / STRIDE_F[P.mode === "run" ? "run" : "walk"]) * P.frames + i * 2.3) % P.frames : waving(e) ? Math.floor((Math.max(0, t) * 2.2 + seed) * WAVE_N) % WAVE_N : 0, blink = P.frames === 1 && !P.back && (t + seed * 3.1) % 3.1 < 0.12, hop = P.hop ? P.hop * Math.abs(Math.sin(t * (P.hop > 0.02 ? 9 : 5) * (0.85 + 0.3 * seed) + i * 1.9)) : 0;
  const tex = crowdTex(e, ph, mov ? b[0] < p[0] : !!e.flip, blink, it.q ?? 0.6, e.soft ?? it.soft ?? 0, it.haze ?? 0);
  return <>{sh > 0 ? <><Shadow p={[p[0] + 0.14, p[1], p[2] - 0.02]} w={1.05 * k} d={0.34 * k} o={sh * 1.0} /><Shadow p={[p[0] + 0.02, p[1] + 0.002, p[2]]} w={0.62 * k} d={0.2 * k} o={sh * 1.9} /></> : null}
    <Billboard tex={tex} p={[p[0], p[1] + hop, p[2]]} w={pl.W} h={pl.H} dy={-pl.footV * pl.H} tint={tint} order={it.order ?? 8} /></>;
};
const Crowd: React.FC<ItemProps> = ({ it, t, shadow, tint }) => <>{(it.list as (Sil | CrowdEntry)[]).map((s, i) => {
  if ("who" in s) return <Person key={i} e={s} i={i} it={it} t={t} shadow={shadow} tint={tint} />;
  const def = castOf(`extra_${s.seed}`), pl = planeOf(def), p = pathAt(s.path, t), b = pathAt(s.path, t + 0.05), mov = Math.hypot(b[0] - p[0], b[2] - p[2]) > 1e-3;
  const ph = s.pose === "run" && mov ? Math.floor(Math.max(0, t) * (30 / 14) * 4 + i * 1.3) % 4 : 0, hop = s.pose === "scared" ? 0.025 * Math.abs(Math.sin(t * 11 + i)) : 0;
  return <React.Fragment key={i}><Shadow p={[p[0] + 0.12, p[1], p[2]]} w={0.95} d={0.36} o={shadow * 0.9} />
    <Billboard tex={silTex(s, ph, s.col ?? it.col ?? "#5F7391")} p={[p[0], p[1] + hop, p[2]]} w={pl.W} h={pl.H} dy={-pl.footV * pl.H} flip={s.flip ?? (mov ? b[0] < p[0] : false)} tint="#ffffff" order={8} /></React.Fragment>; })}</>;

// ---------- soap suds on the floor ----------
const sudsTex = () => paint("suds", 1024, 512, (c, W, H) => {
  c.clearRect(0, 0, W, H);
  for (let i = 0; i < 150; i++) { const a = 6.283 * hash(i * 2.3), r = Math.sqrt(hash(i * 5.7)); c.fillStyle = "rgba(255,255,255,0.72)"; c.beginPath(); c.arc(W / 2 + Math.cos(a) * r * W * 0.42, H / 2 + Math.sin(a) * r * H * 0.4, 10 + 34 * hash(i * 9.1), 0, 7); c.fill(); }
  for (let i = 0; i < 170; i++) { const a = 6.283 * hash(i * 3.3 + 1), r = Math.sqrt(hash(i * 6.1)), x = W / 2 + Math.cos(a) * r * W * 0.44, y = H / 2 + Math.sin(a) * r * H * 0.43, R = 6 + 17 * hash(i * 4.7);
    c.strokeStyle = i % 3 ? "rgba(140,190,224,0.75)" : "rgba(246,170,190,0.8)"; c.lineWidth = 2.6; c.beginPath(); c.arc(x, y, R, 0, 7); c.stroke(); c.fillStyle = "rgba(255,255,255,0.9)"; c.beginPath(); c.arc(x - R * 0.35, y - R * 0.35, R * 0.22, 0, 7); c.fill(); }
}, false);
let sudMat: THREE.Material | null = null;
const Suds: React.FC<ItemProps> = ({ it, t }) => { // it: at, w, d, n (bubbles)
  const [x, y, z] = it.at as V3, w: number = it.w ?? 4, d: number = it.d ?? 1.6, ball = geo("bub", () => new THREE.SphereGeometry(1, 14, 10));
  sudMat ??= new THREE.MeshLambertMaterial({ color: "#FFFFFF", emissive: "#8FA6B8", transparent: true, opacity: 0.62 });
  return <><mesh position={[x, y + 0.014, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><planeGeometry args={[w, d]} /><meshBasicMaterial map={sudsTex()} transparent opacity={0.94} depthWrite={false} polygonOffset polygonOffsetFactor={-3} toneMapped={false} /></mesh>
    {Array.from({ length: (it.n as number) ?? 12 }, (_, i) => { const s = (0.022 + 0.04 * hash(i * 3.9)) * (1 + 0.1 * Math.sin(t * 5 + i * 2));
      return <mesh key={i} geometry={ball} material={sudMat!} renderOrder={12} position={[x + (hash(i * 7.3) - 0.5) * w * 0.8, y + s * 0.75, z + (hash(i * 2.9) - 0.5) * d * 0.7]} scale={s} />; })}</>;
};

// ---------- moped (3D, un-outlined; a seated rider puppet stands just in front of it) ----------
const MOPED: Record<string, () => SetBatch> = {}, mopedOf = (col: string) => (MOPED[col] ??= () => { const b = new SetBatch(); moped(b, col); return b; });
const Moped: React.FC<ItemProps> = ({ it, t, slope = 0 }) => <group position={pathAt(it.path!, t)} rotation={[0, 0, -Math.atan(slope)]}><group rotation={[0, it.yaw ?? 0, 0]}><SetMeshes make={mopedOf(it.col ?? "#E05A4E")} mode="decal" id={`item:moped${it.col ?? ""}`} /></group></group>;

// ---------- skid marks: rubber-dark streaks burnt into the floor behind a dragged prop ----------
const skidTex = () => tex("skid", 1024, 128, (c, _b, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 26; i++) { const y = H * (0.12 + 0.76 * hash(i * 3.1)), x0 = W * 0.34 * hash(i * 5.3), k = i % 3 === 0, g = c.createLinearGradient(x0, 0, W, 0), col = k ? "255,250,236" : "52,40,66"; g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.35, `rgba(${col},${k ? 0.5 : 0.42})`); g.addColorStop(1, `rgba(${col},${k ? 0.75 : 0.8})`); c.strokeStyle = g; c.lineWidth = 1.5 + 5 * hash(i * 7.9); c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(W * 0.6, y + 5 * (hash(i) - 0.5), W, y); c.stroke(); } }, { repeat: false, bump: false }).map;
const Skid: React.FC<ItemProps> = ({ it, t }) => { // it: from (x), path (the dragged prop), w (z width), dx (end offset)
  const p = pathAt(it.path!, t), x1 = p[0] + (it.dx ?? 0), L = x1 - (it.from as number); if (L < 0.03) return null;
  return <mesh position={[x1 - L / 2, p[1] * 0 + 0.011, p[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><planeGeometry args={[L, it.w ?? 0.4]} /><meshBasicMaterial map={skidTex()} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-4} toneMapped={false} /></mesh>; };

registerItem("moped", Moped); registerItem("skid", Skid); registerItem("volcano", Volcano); registerItem("book_tower", Books); registerItem("sprite", Sprite); registerItem("crowd", Crowd); registerItem("suds", Suds);
