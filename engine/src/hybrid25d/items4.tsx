// Act 3 patch items (registry.ts): "bucket_knock" (the open bucket: an elbow knocks it, it rocks and teeters, then tips off its
// crate), "plume" (a red-orange foam jet out of the volcano's crater), "scrap_tuck" (a corner of cardboard sliding in behind
// Sam's thermos). Pure functions of t, geometry built once. The approved items they extend stay untouched in items3 / volcano.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { registerItem, ItemProps } from "./registry";
import type { V3 } from "./runtime";
import { SetMeshes } from "./sets/SetMeshes";
import { mat, tex, rbox } from "./sets/school/look";
import { clamp01, easeInOutCubic, hash, lerp, smooth } from "./motion";
import { Contact, makeBucketMesh, pinkTopTex, PINK } from "./items3";
import { FOAM_PAL } from "./volcano";
import { bucketMouth, bucketPose, craterAt, KnockSpec } from "./itemMath";

const ball = new THREE.SphereGeometry(1, 14, 10), bead = new THREE.IcosahedronGeometry(1, 2);
let TOPM: THREE.Material | null = null; const pinkTop = () => (TOPM ??= new THREE.MeshLambertMaterial({ map: pinkTopTex(), emissive: "#5A1A3A" }));
const goo = () => mat(PINK, { gloss: 60, emissive: "#5A1A3A" });

// ---------- the bucket ----------
/** it: at, dir, drop (as "bucket"), hit (t of the knock), go (t it goes over) */
const BucketKnock: React.FC<ItemProps> = ({ it, t }) => {
  const s = it as unknown as KnockSpec, P = bucketPose(s, t), G = t - s.go, lv = P.ang > 0.05 || P.ang < -0.02 ? Math.max(-0.2, Math.min(0.2, P.ang)) : P.ang, slosh = t > s.hit ? 0.1 * Math.exp(-0.5 * (t - s.hit)) * Math.sin((t - s.hit) * 9.5) : 0;
  const drips = t > s.go - 1.3 && G < 0.2 ? [0, 1, 2] : [], pour = G > 0.34 ? Array.from({ length: 34 }, (_, i) => s.go + 0.36 + i * 0.032).filter((te) => te < t) : [];
  const dir: V3 = [Math.cos(s.dir), 0, -Math.sin(s.dir)], side: V3 = [-dir[2], 0, dir[0]];
  return <><Contact p={s.at} w={0.55} d={0.5} o={0.75 * (1 - P.fall)} />{P.fall > 0.6 ? <Contact p={[P.piv[0] + dir[0] * 0.14, 0, P.piv[2] + dir[2] * 0.14]} w={0.6} d={0.55} o={0.8 * clamp01((P.fall - 0.6) / 0.4)} /> : null}
    <group position={P.piv} rotation={[0, s.dir, 0]}><group rotation={[0, 0, -P.ang]}><group position={[-0.2, 0, 0]}>
      <SetMeshes make={makeBucketMesh} mode="decal" id="item:bucket" />
      {P.level > 0.03 ? <group position={[0, 0.02 + P.level, 0]} rotation={[0, 0, lv * 0.8 + slosh]}><mesh rotation={[-Math.PI / 2, 0, 0]} material={pinkTop()}><circleGeometry args={[0.158 + 0.13 * P.level, 28]} /></mesh></group> : null}
    </group></group></group>
    {drips.map((i) => { const u = ((t - s.go + 1.3) * 1.5 + i / 3) % 1, m = bucketMouth(s, t).p, y = m[1] - 0.02 - 1.1 * u * u * (0.35 + m[1] * 0.5); return y > 0.02 ? <mesh key={"d" + i} geometry={ball} material={goo()} position={[m[0] + dir[0] * 0.02 + side[0] * (i - 1) * 0.05, y, m[2] + dir[2] * 0.02 + side[2] * (i - 1) * 0.05]} scale={[0.014, 0.024, 0.014]} /> : null; })}
    {pour.map((te, i) => { const m = bucketMouth(s, te), T = t - te, v = 0.75 + 0.5 * hash(i * 3.1), w = (hash(i * 5.7) - 0.5) * 0.7, x = m.p[0] + m.ax[0] * v * T + side[0] * w * 0.24, z = m.p[2] + m.ax[2] * v * T + side[2] * w * 0.24, y = m.p[1] - 0.06 + m.ax[1] * v * T - 4.9 * T * T, r = 0.05 + 0.04 * hash(i * 9.3);
      if (y > 0.03) return <mesh key={i} geometry={ball} material={goo()} position={[x, y, z]} scale={[r, r * (1 + Math.min(0.8, 2.2 * T)), r]} />;
      const tl = (m.ax[1] * v + Math.sqrt(Math.max(0, m.ax[1] * m.ax[1] * v * v + 19.6 * Math.max(0.01, m.p[1] - 0.09)))) / 9.8, g = clamp01((T - tl) / 0.45), X = m.p[0] + m.ax[0] * v * tl + side[0] * w * (0.24 + 0.34 * g) + dir[0] * 0.3 * g * hash(i * 2.3), Z = m.p[2] + m.ax[2] * v * tl + side[2] * w * (0.24 + 0.34 * g) + dir[2] * 0.3 * g * hash(i * 2.3);  // it lands, flattens and creeps outward: the puddle the wave starts from
      return <mesh key={i} geometry={ball} material={goo()} position={[X, 0.012, Z]} rotation={[0, i, 0]} scale={[r * lerp(1.1, 2.9, g), lerp(0.03, 0.017, g), r * lerp(1.1, 2.3, g)]} />; })}</>;
};

// ---------- the eruption ----------
const CORE = 90, SPRAY = 150, NP = CORE + SPRAY;
/** it: path, tipK | tip (as the volcano it sits on), t0 (the burst), punch (s of full pressure), v (m/s at the crater), tail 0..1 (pressure after the punch) */
const Plume: React.FC<ItemProps> = ({ it, t }) => {
  const t0: number = it.t0 ?? 0, punch: number = it.punch ?? 1.1, V: number = it.v ?? 6.2, tail: number = it.tail ?? 0.45, inst = useRef<THREE.InstancedMesh>(null), m = useMemo(() => mat("#ffffff", { gloss: 46, emissive: "#4A1006" }), []);
  useLayoutEffect(() => { const q = inst.current; if (!q) return; const c = new THREE.Color(); for (let i = 0; i < NP; i++) q.setColorAt(i, c.set(FOAM_PAL[Math.floor(hash(i * 3.7 + 1) * FOAM_PAL.length)])); if (q.instanceColor) q.instanceColor.needsUpdate = true; }, []);
  useLayoutEffect(() => { const q = inst.current; if (!q) return; const M = new THREE.Matrix4(), S = new THREE.Vector3(), O = new THREE.Vector3(), R = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), life = 1.5;
    for (let i = 0; i < NP; i++) { const core = i < CORE, n = core ? i : i - CORE, N = core ? CORE : SPRAY, per = core ? 0.8 : life, a0 = t - t0 - (n / N) * per; let k = Math.floor(a0 / per), T = a0 - k * per; if (a0 < 0) { k = -1; T = 0; }
      const te = t0 + (n / N) * per + k * per, on = k >= 0; if (!on) { M.makeScale(0.0001, 0.0001, 0.0001); M.setPosition(0, -9, 0); q.setMatrixAt(i, M); continue; }
      const pr = te - t0 < punch ? 1 : lerp(1, tail, smooth((te - t0 - punch) / 0.5)), c = craterAt(it.path as never, it.tipK, it.tip ?? 0, te), h = (z: number) => hash(i * z + k * 1.7), ang = 6.283 * h(5.1), sp = core ? 0.24 * h(2.3) : 0.35 + 1.25 * h(2.3), vy = V * pr * (core ? 0.86 + 0.16 * h(7.7) : 0.55 + 0.5 * h(7.7)), g = 9.8, r0 = 0.1 * Math.sqrt(h(3.9));
      const x = c[0] + Math.cos(ang) * (r0 + sp * T) + 0.35 * T, y = c[1] - 0.12 + vy * T - (g / 2) * T * T, z = c[2] + Math.sin(ang) * (r0 + sp * T), v1 = vy - g * T, size = (core ? 0.075 + 0.075 * h(9.1) : 0.03 + 0.055 * h(9.1)) * (0.75 + 0.25 * pr) * (core ? 1 + 0.9 * T : 1) * clamp01(T / 0.05 + 0.4) * (core ? 1 - smooth((T - 0.5) / 0.3) : 1);
      if (y < 0.04) { M.makeScale(size * 1.7, 0.012, size * 1.7); M.setPosition(x, 0.014, z); q.setMatrixAt(i, M); continue; } // splats on the floor for the rest of its life
      const st = 1 + Math.min(core ? 0.7 : 1.1, Math.abs(v1) / (core ? 7 : 5)); D.set(Math.cos(ang) * sp + 0.35, v1, Math.sin(ang) * sp).normalize(); R.setFromUnitVectors(U, D); S.set(Math.max(0.0001, size / Math.sqrt(st)), Math.max(0.0001, size * st), Math.max(0.0001, size / Math.sqrt(st))); M.compose(O.set(x, y, z), R, S); q.setMatrixAt(i, M); }
    q.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={inst} args={[bead, m, NP]} frustumCulled={false} />;
};

// ---------- the hidden scrap ----------
const boardTex = () => tex("scrapboard", 128, 96, (c, _b, W, H) => { c.fillStyle = "#C0905A"; c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? "rgba(90,56,26,0.28)" : "rgba(255,230,190,0.2)"; c.fillRect(0, (i * H) / 9, W, 3); } c.strokeStyle = "#7C532B"; c.lineWidth = 7; c.strokeRect(2, 2, W - 4, H - 4); }, { repeat: false, bump: false });
/** it: from (the hand), via (bezier handle), to (behind the thermos), t0, t1, yaw, roll, w, h: a small torn piece of booth cardboard on the table */
const ScrapTuck: React.FC<ItemProps> = ({ it, t }) => { if (t < it.t0) return null; const u = easeInOutCubic(clamp01((t - it.t0) / Math.max(0.05, it.t1 - it.t0))), a = it.from as V3, b = it.to as V3, w: number = it.w ?? 0.1, h: number = it.h ?? 0.085;
  const p: V3 = [lerp(a[0], b[0], u), lerp(a[1], b[1] + h * 0.52, u) + 0.05 * Math.sin(Math.PI * u), lerp(a[2], b[2], u)]; const q = it.via as V3 | undefined; if (q) { const n = 1 - u, z: V3 = [b[0], b[1] + h * 0.52, b[2]]; for (const i of [0, 1, 2]) p[i] = n * n * a[i] + 2 * n * u * q[i] + u * u * z[i]; } // via: goes round the side of the thing it hides behind
  return <><Contact p={b} w={w * 1.6} d={0.07} o={0.7 * u} /><group position={p} rotation={[-0.14 * u, it.yaw ?? 0, lerp(-0.25, it.roll ?? 0.2, u)]}><mesh geometry={useMemo(() => rbox(w, h, 0.007, 0.002), [w, h])} material={mat("#ffffff", { t: boardTex() })} /></group></>; };

registerItem("bucket_knock", BucketKnock); registerItem("plume", Plume); registerItem("scrap_tuck", ScrapTuck);
