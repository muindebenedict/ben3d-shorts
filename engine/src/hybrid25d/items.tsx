// Reusable 3D hero items for episodes (registry.ts): "volcano" (6 ft on an AV cart, live foam), "book_tower" (instanced
// exercise books, stacked -> analytic collapse), "sprite" (inked 2D art on a billboard), "crowd" (cached background
// silhouettes), "suds" (soapy floor). All motion is a pure function of t; geometry / textures are built once.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { registerItem, ItemProps } from "./registry";
import { pathAt, resolveActor, ActorTrack } from "./performance";
import type { V3 } from "./runtime";
import { INK } from "./palette";
import { lam, paint } from "./sets/kit3d";
import { sign } from "./sets/school/common";
import { ART } from "./parts/school";
import { castOf } from "./roles";
import { drawCharacter, canvasOf } from "./rig2d";
import { CANVAS_W } from "./metrics";
import { planeOf } from "./Puppet3D";
import { clamp01, easeOutCubic, hash, lerp, smooth } from "./motion";

// ---------- ink hull (hero props only, the world stays un-outlined) ----------
const HULL = new Map<string, THREE.Material>();
const hull = (w: number) => {
  const k = INK + w; let m = HULL.get(k); if (m) return m;
  m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: { value: new THREE.Color(INK).convertLinearToSRGB() } },
    vertexShader: `void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normalize(normal) * ${w.toFixed(4)}, 1.0); }`,
    fragmentShader: "uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0); }" });
  HULL.set(k, m); return m;
};
const inkBasic = () => { const k = "basic" + INK; let m = HULL.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, fog: false, toneMapped: false }); HULL.set(k, m); } return m; };
const GEO = new Map<string, THREE.BufferGeometry>();
const geo = (k: string, f: () => THREE.BufferGeometry) => { let g = GEO.get(k); if (!g) { g = f(); GEO.set(k, g); } return g; };
const Inked: React.FC<{ g: THREE.BufferGeometry; m: THREE.Material; w?: number }> = ({ g, m, w = 0.014 }) => <><mesh geometry={g} material={m} /><mesh geometry={g} material={hull(w)} /></>;
const box = (s: V3, p: V3) => new THREE.BoxGeometry(...s).translate(...p);
/** several boxes as one mesh + one ink mesh (the same boxes grown by w) */
const boxes = (key: string, list: [V3, V3][], w = 0.012) => [
  geo(key, () => mergeGeometries(list.map(([s, p]) => box(s, p)))!),
  geo(key + "h", () => mergeGeometries(list.map(([s, p]) => box([s[0] + 2 * w, s[1] + 2 * w, s[2] + 2 * w], p)))!)] as const;
let blobT: THREE.CanvasTexture | null = null;
const blob = () => {
  if (blobT) return blobT; const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d")!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(30,19,11,0.9)"); g.addColorStop(0.55, "rgba(30,19,11,0.62)"); g.addColorStop(1, "rgba(30,19,11,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); blobT = new THREE.CanvasTexture(cv); return blobT;
};
const Shadow: React.FC<{ p: V3; w: number; d: number; o: number }> = ({ p, w, d, o }) => (
  <mesh position={[p[0], p[1] + 0.012, p[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}><planeGeometry args={[w, d]} />
    <meshBasicMaterial map={blob()} transparent opacity={Math.min(1, o)} depthWrite={false} polygonOffset polygonOffsetFactor={-4} toneMapped={false} /></mesh>);

// ---------- volcano on the AV cart ----------
export const VOLCANO = { h: 1.83, base: 0.5, r: 0.8 };              // cone height 6 ft, cart top height, base radius
const RED = "#EC4B3C", RED2 = "#FF7B62";
const coneGeo = () => geo("cone", () => {
  const pr: [number, number][] = [[0.8, 0], [0.74, 0.14], [0.6, 0.45], [0.47, 0.85], [0.36, 1.25], [0.29, 1.6], [0.28, 1.8], [0.22, 1.83], [0.17, 1.72], [0.02, 1.62]];
  const g = new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), 20), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), seg = Math.round(((a + Math.PI) / (2 * Math.PI)) * 20) % 20;
    const k = 1 + (y < 1.7 ? 0.13 : 0.03) * (hash(seg * 3.1 + Math.round(y * 10)) - 0.5) + 0.05 * Math.sin(a * 5); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g; });
const streakGeo = () => geo("streak", () => mergeGeometries([0.35, 1.25, 2.0, 2.9, 4.1, 5.3].map((a, i) => {
  const rr = (y: number) => lerp(0.8, 0.3, Math.pow(y / 1.8, 0.62)) + 0.02, end = [0.55, 0.95, 0.3, 0.8, 0.6, 1.0][i];
  const pts = [1.86, 1.72, 1.4, (1.4 + end) / 2, end].map((y, j) => { const b = a + 0.06 * Math.sin(j * 2 + i), r = j === 0 ? 0.2 : rr(y); return new THREE.Vector3(Math.cos(b) * r, y, Math.sin(b) * r); });
  return mergeGeometries([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.062 + 0.018 * (i % 2), 7), new THREE.SphereGeometry(0.1 + 0.02 * (i % 2), 9, 7).translate(pts[4].x, pts[4].y, pts[4].z)])!; }))!);
const FOAM = Array.from({ length: 12 }, (_, i) => { const ring = i < 8, a = (i / 8) * 6.283 + 0.3, r = ring ? 0.23 : 0.1 * (i % 2 ? 1 : -1);
  return { p: [Math.cos(a) * r, 1.84 + (ring ? 0.02 * (i % 3) : 0.12 + 0.05 * (i - 8)), Math.sin(a) * r] as V3, s: (ring ? 0.135 : 0.17) + 0.035 * hash(i * 2.7), f: 1.1 + 0.7 * hash(i * 5.3), ph: 6.28 * hash(i * 9.1) }; });
const SX = [-1, 1] as const;
const Volcano: React.FC<ItemProps> = ({ it, t, shadow }) => { // it: path, wob 0..1 (cart rattle), foam 0..1.6 (level), splash 0..1, yaw, dir (travel), tip (rad, leans toward +x)
  const p = pathAt(it.path!, t), wob: number = it.wob ?? 0.4, foam: number = it.foam ?? 1, sp: number = it.splash ?? 0.5, dir: number = it.dir ?? 1;
  const lean = -(it.tip ?? 0) + 0.05 * wob * Math.sin(t * 9.1) + 0.03 * wob * Math.sin(t * 14.7 + 1), hop = 0.02 * wob * Math.abs(Math.sin(t * 18)), slosh = 0.07 * wob * Math.sin(t * 9.1 - 1.1); // foam lags the cart
  const steel = lam("#AEB7C2"), dark = lam("#6E7885"), ball = geo("ball", () => new THREE.IcosahedronGeometry(1, 2)), red = lam(RED, { emissive: "#5A120C" }), red2 = lam(RED2, { emissive: "#5A1E14" });
  const posts = SX.flatMap((x) => SX.map((z) => [[0.05, 0.4, 0.05], [x * 0.79, 0.3, z * 0.51]] as [V3, V3]));
  const [shelf, shelfH] = boxes("cart" + dir, [[[1.7, 0.05, 1.15], [0, 0.475, 0]], [[1.6, 0.05, 1.05], [0, 0.2, 0]], ...posts, [[0.05, 0.62, 0.05], [-0.92 * dir, 0.75, 0.42]], [[0.05, 0.62, 0.05], [-0.92 * dir, 0.75, -0.42]], [[0.06, 0.06, 0.95], [-0.95 * dir, 1.06, 0]]]);
  const wheel = geo("wheel", () => new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12).rotateX(Math.PI / 2)), spin = -p[0] / 0.1;
  const tag = sign("entry7", 320, 128, "#FFF6DC", [{ s: "VOLCANO", y: 0.55, px: 62, col: "#C8443B" }]);
  return <>
    <Shadow p={[p[0] + 0.1, p[1], p[2] - 0.03]} w={2.5} d={1.7} o={shadow * 1.25} />
    <group position={[p[0], p[1] + hop, p[2]]} rotation={[0, it.yaw ?? 0, lean]}>
      <mesh geometry={shelf} material={steel} /><mesh geometry={shelfH} material={inkBasic()} />
      {SX.flatMap((x) => SX.map((z) => <group key={x + "," + z} position={[x * 0.72, 0.1 - hop, z * 0.48]} rotation={[0, 0.45 * wob * Math.sin(t * 23 + x * 2 + z), 0]}><group rotation={[0, 0, spin]}><Inked g={wheel} m={dark} w={0.012} /></group></group>))}
      <mesh position={[0.1, 0.31, 0.585]} material={lam("#ffffff", { map: tag })}><planeGeometry args={[0.72, 0.28]} /></mesh>
      <group position={[0, VOLCANO.base, 0]} rotation={[0, 0, lean * 0.7]}>
        <Inked g={coneGeo()} m={lam("#9A6547", { flat: true })} w={0.017} /><Inked g={streakGeo()} m={red} w={0.014} />
        {FOAM.map((b, i) => { // foam wobble: every blob breathes on its own phase and sloshes against the cart lean
          const wv = 6.283 * b.f * t + b.ph, k = b.s * foam * (1 + 0.13 * Math.sin(wv)), up = 0.06 * (foam - 1) + 0.025 * Math.sin(wv + 0.8), sq = 0.8 + 0.25 * foam;
          return <group key={i} position={[b.p[0] * sq + slosh * (b.p[1] - 1.6) * 2, b.p[1] + up, b.p[2] * sq]} scale={[k * 1.05, k * (1 - 0.1 * Math.sin(wv)), k]}><Inked g={ball} m={i % 3 === 1 ? red2 : red} w={0.09} /></group>; })}
        {Array.from({ length: Math.round(9 * sp) }, (_, i) => { // flung foam drops: looped ballistic arcs, thrown backwards by the ride
          const P = 0.7 + 0.35 * hash(i * 3.7), c = t / P + hash(i * 1.9) + 5, n = Math.floor(c), u = c - n, a = 6.283 * hash(i * 5.1 + n * 2.3), v = 0.9 + 0.9 * hash(i + n * 7.7), T = u * P, s = 0.05 * (0.7 + 0.6 * hash(i * 8.3)) * (1 - 0.5 * smooth((u - 0.7) / 0.3));
          return <group key={"s" + i} position={[Math.cos(a) * (0.2 + v * T) - dir * 0.7 * T, 1.95 + 2.1 * T - 4.6 * T * T, Math.sin(a) * (0.2 + v * T)]} scale={s}><Inked g={ball} m={i % 2 ? red2 : red} w={0.18} /></group>; })}
      </group>
    </group></>;
};

// ---------- exercise-book tower ----------
export const BOOK = { w: 0.36, h: 0.052, d: 0.27 };
const BCOL = ["#D9594C", "#3F7FBF", "#E8B23E", "#5B9A62", "#8D6BB5", "#DD8142", "#2E8C86"];
const Books: React.FC<ItemProps> = ({ it, t, shadow }) => { // it: at, rows, hit (s, collapse time), dir, late (s, last book flops)
  const [ax, ay, az] = it.at as V3, rows: number = it.rows ?? 25, hit: number = it.hit ?? 1e9, dir: number = it.dir ?? 1, late: number = it.late ?? hit + 0.9, n = rows * 4;
  const cover = geo("bcover", () => mergeGeometries([box([BOOK.w, 0.008, BOOK.d], [0, BOOK.h / 2 - 0.004, 0]), box([BOOK.w, 0.008, BOOK.d], [0, -BOOK.h / 2 + 0.004, 0]), box([0.012, BOOK.h, BOOK.d], [-BOOK.w / 2 + 0.006, 0, 0])])!);
  const pages = geo("bpages", () => box([BOOK.w - 0.02, BOOK.h - 0.016, BOOK.d - 0.02], [-0.002, 0, 0])), hb = geo("bhull", () => box([BOOK.w + 0.02, BOOK.h + 0.018, BOOK.d + 0.02], [0, 0, 0]));
  const r0 = useRef<THREE.InstancedMesh>(null), r1 = useRef<THREE.InstancedMesh>(null), r2 = useRef<THREE.InstancedMesh>(null);
  const mats = useMemo(() => [new THREE.MeshLambertMaterial({ color: "#ffffff" }), new THREE.MeshLambertMaterial({ color: "#FBF5E6" })], []);
  useLayoutEffect(() => { const m = r0.current; if (!m) return; const c = new THREE.Color(); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(BCOL[Math.floor(hash(i * 1.7 + 3) * 7)])); if (m.instanceColor) m.instanceColor.needsUpdate = true; }, [n]);
  useLayoutEffect(() => {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3(), refs = [r0, r1, r2];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 4), q = i % 4, h = (k: number) => hash(i * 3.17 + k * 11.3), last = i === n - 1, sway = 0.012 * Math.sin(row * 0.55) + 0.02 * Math.sin(row * 0.21 + 1);
      const p0: V3 = [ax + (q % 2 ? 0.19 : -0.19) + sway + 0.018 * (h(1) - 0.5), ay + BOOK.h * (row + 0.5), az + (q > 1 ? 0.145 : -0.145) + 0.02 * (h(2) - 0.5)];
      const a = 6.283 * h(4), R = 1.5 * Math.sqrt(h(5)), mound = Math.max(0, 0.62 * (1 - R / 1.35)); // rest: a mound thrown along the hit direction
      const p1: V3 = last ? [ax + dir * 1.25, ay + 0.03, az + 0.75] : [ax + dir * 0.45 + Math.cos(a) * R * 1.05, ay + BOOK.h / 2 + mound * (0.25 + 0.75 * h(6)), az + Math.sin(a) * R * 0.62];
      const t0 = last ? late : hit + 0.1 * h(7) + 0.1 * (1 - row / rows), D = last ? 0.42 : 0.42 + 0.4 * h(8), u = clamp01((t - t0) / D), e = easeOutCubic(u), top = last ? 0.15 : 0.35 + 0.75 * h(9) * (0.4 + row / rows);
      const w0: V3 = last && t > hit ? [ax + dir * 0.75, ay + 0.6, az + 0.3] : p0, m = lerp(u, e, 0.5);
      P.set(lerp(w0[0], p1[0], m), lerp(w0[1], p1[1], u * u) + 4 * top * u * (1 - u) * (1 - u * 0.4), lerp(w0[2], p1[2], m));
      const flip = last ? Math.PI : (h(10) > 0.5 ? 2 * Math.PI : 0) + (h(10) > 0.25 ? Math.PI : 0), rough = mound > 0.05 ? 1 : 0.06;
      E.set(last ? 0 : 0.55 * (h(11) - 0.5) * rough * u, 0.16 * (h(3) - 0.5) + 3 * (h(12) - 0.5) * e, -dir * flip * e + (last ? 0 : 0.5 * (h(13) - 0.5) * rough * u));
      Q.setFromEuler(E); M.compose(P, Q, one); for (const r of refs) r.current?.setMatrixAt(i, M);
    }
    for (const r of refs) if (r.current) r.current.instanceMatrix.needsUpdate = true;
  });
  return <><Shadow p={[ax + (t > hit ? dir * 0.45 : 0.1), ay, az]} w={t > hit ? 3.8 : 1.3} d={t > hit ? 2.3 : 1.0} o={shadow * (t > hit ? 0.8 : 1.2)} />
    <instancedMesh ref={r0} args={[cover, mats[0], n]} frustumCulled={false} /><instancedMesh ref={r1} args={[pages, mats[1], n]} frustumCulled={false} /><instancedMesh ref={r2} args={[hb, inkBasic(), n]} frustumCulled={false} /></>;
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
    c.scale(q, q); drawCharacter(c, def, st.pose); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-atop"; c.globalAlpha = 0.88; c.fillStyle = col; c.fillRect(0, 0, CANVAS_W, h); });
};
const Crowd: React.FC<ItemProps> = ({ it, t, shadow }) => <>{(it.list as Sil[]).map((s, i) => {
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

registerItem("volcano", Volcano); registerItem("book_tower", Books); registerItem("sprite", Sprite); registerItem("crowd", Crowd); registerItem("suds", Suds);
