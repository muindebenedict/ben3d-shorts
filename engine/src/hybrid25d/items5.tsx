// Act 4-5 hero items (registry.ts). "cart" = the volcano cart on a curving path, with Sam's grab rail and the silver tape loop on it;
// "booth" = Sam's whole table (board, glider, thermos) as one movable prop; "pour" = the last gallon of foam falling on somebody;
// "red_pool" = foam on the floor; "scoreboard" = the wall scoreboard rattling; "laptop_drop" = a laptop tumbling to the floor;
// "smoke" = thin wisps from hot rubber. Sprites added here: neon_shoe, foam_glob, ribbon. All motion is a pure function of t.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { registerItem, ItemProps } from "./registry";
import { pathAt } from "./performance";
import type { V3 } from "./runtime";
import { INK } from "./palette";
import { ink } from "./draw";
import { SetBatch } from "./sets/kit3d";
import { SetMeshes } from "./sets/SetMeshes";
import { mat, steel, strut, tex } from "./sets/school/look";
import { samBooth } from "./sets/school/Act2Sets";
import { scoreboard } from "./sets/school/GymA";
import { TABLE } from "./sets/school/kitA2";
import { ART } from "./parts/school";
import { shoeFor } from "./parts/outfits";
import { Volcano, FOAM_PAL } from "./volcano";
import { GliderRamp, Laptop } from "./items2";
import { Thermos3D, Contact } from "./items3";
import { CartMove, cartYaw, craterLip, LOOP, RAIL, smoothKeys } from "./itemMath";
import { clamp01, easeOutBack, easeOutCubic, hash, lerp, smooth } from "./motion";

const MAKE = new Map<string, () => SetBatch>();
const Mesh: React.FC<{ id: string; build: (b: SetBatch) => void }> = ({ id, build }) => { let m = MAKE.get(id); if (!m) { m = () => { const b = new SetBatch(); build(b); return b; }; MAKE.set(id, m); } return <SetMeshes make={m} mode="decal" id={`item:${id}`} />; };
const GEO = new Map<string, THREE.BufferGeometry>(), geo = (k: string, f: () => THREE.BufferGeometry) => { let g = GEO.get(k); if (!g) { g = f(); GEO.set(k, g); } return g; };

// ---------- the cart ----------
const tapeM = () => mat("#C9D1DB", { gloss: 85, reflect: 0.3, side: THREE.DoubleSide, t: tex("tapeweave", 128, 64, (c, _b, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#8F98A5"); g.addColorStop(0.18, "#F4F6F9"); g.addColorStop(0.55, "#C2CAD4"); g.addColorStop(1, "#7E8794"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(60,68,82,0.4)"; c.lineWidth = 1.4; for (let x = 4; x < W; x += 9) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 5 * Math.sin(x), H); c.stroke(); } }, { bump: false }) });
const loopGeo = () => { const g = new THREE.CylinderGeometry(1, 1, 0.062, 40, 1, true); g.rotateZ(Math.PI / 2); return g; };
const mid = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
/** it: everything "volcano" takes, plus yawK [{t,v}] | yaw (heading, rad: + turns left), rail (default on), tape { a, b (t of the two wraps), loop (t it snaps out), off (t it tears away), pull 0..1 } */
const Cart: React.FC<ItemProps> = (q) => {
  const { it, t } = q, p = pathAt(it.path!, t), yaw = cartYaw(it as unknown as CartMove, t), tp = it.tape as { a: number; b: number; loop: number; off?: number; pull?: number } | undefined, on = tp && !(tp.off !== undefined && t >= tp.off);
  const wrap = (t0: number, u: number, i: number) => { const e = clamp01((t - t0) / 0.18); if (e <= 0) return null; const c = mid(RAIL[1], RAIL[2], u), d = Math.atan2(-(RAIL[2][2] - RAIL[1][2]), RAIL[2][0] - RAIL[1][0]); return <mesh key={i} position={c} rotation={[0, d, 0]} scale={[1, 0.055 * easeOutBack(e, 1.8), 0.055 * easeOutBack(e, 1.8)]} geometry={geo("tapewrap", () => { const g = new THREE.CylinderGeometry(1, 1, 0.075, 20, 1, true); g.rotateZ(Math.PI / 2); return g; })} material={tapeM()} />; };
  const L = tp ? clamp01((t - tp.loop) / 0.28) : 0, le = L > 0 ? easeOutBack(L, 2.4) : 0, pull = tp?.pull ?? 0;
  return <group position={p} rotation={[0, yaw, 0]}><Volcano {...q} it={{ ...it, yaw: 0, path: [{ t: 0, p: [0, 0, 0] }], spinV: it.lock !== undefined && t > it.lock ? 0 : -(p[0] * Math.cos(yaw) - p[2] * Math.sin(yaw)) / 0.085, sunYaw: yaw }}>
    {it.rail === false ? null : <Mesh id="cart_rail" build={(b) => { const S = steel("#C3CBD5"); for (let i = 0; i < RAIL.length - 1; i++) strut(b, S, RAIL[i], RAIL[i + 1], 0.036, true); for (const k of RAIL) b.geo(S, new THREE.SphereGeometry(0.019, 12, 9), k); }} />}
    {on ? <>{wrap(tp.a, 0.12, 0)}{wrap(tp.b, 0.36, 1)}
      {le > 0 ? <group position={[LOOP[0] + 0.05 * (1 - pull), LOOP[1], LOOP[2]]} rotation={[0, 0.62, 0.06 * Math.sin(t * 9) * (1 - pull)]}><mesh geometry={geo("taploop", loopGeo)} material={tapeM()} scale={[1, 0.15 * le, 0.115 * le * (1 - 0.12 * pull)]} /><mesh geometry={geo("taploop", loopGeo)} material={mat("#6F7885")} scale={[1.04, 0.143 * le, 0.108 * le]} /></group> : null}</> : null}
  </Volcano></group>;
};

// ---------- Sam's table ----------
/** it: path | at (floor point under its middle), yaw, run (as "glider_ramp"), bump (t0: a gust shakes the table) */
const Booth: React.FC<ItemProps> = ({ it, t, ...r }) => { const p = it.path ? pathAt(it.path, t) : (it.at as V3), T = TABLE.h + 0.001, u = it.bump !== undefined ? t - it.bump : -1, j = u > 0 ? 0.02 * Math.exp(-u * 3.2) * Math.sin(u * 34) : 0;
  return <group position={[p[0], p[1], p[2]]} rotation={[0, it.yaw ?? 0, j]}><Mesh id="sam_booth" build={(b) => samBooth(b, 0, 0, TABLE.h)} /><GliderRamp {...r} t={t} it={{ kind: "glider_ramp", at: [-0.33, T, 0.17], run: it.run }} />{it.thermos === false ? null : <Thermos3D {...r} t={t} it={{ kind: "thermos3d", at: [0.55, T, 0.18] }} />}</group>; };

// ---------- the last gallon ----------
const bead = () => geo("fbead", () => new THREE.IcosahedronGeometry(1, 2));
const NB = 300;
/** it: path, yawK | yaw, tipK | tip (of the cart it leaves), t0, t1 (stream), to (world point it lands on: top of the head), r (spread) */
const Pour: React.FC<ItemProps> = ({ it, t }) => {
  const ref = useRef<THREE.InstancedMesh>(null), M0 = useMemo(() => mat("#ffffff", { gloss: 46, emissive: "#3A0B06" }), []);
  useLayoutEffect(() => { const m = ref.current; if (!m) return; const c = new THREE.Color(); for (let i = 0; i < NB; i++) m.setColorAt(i, c.set(FOAM_PAL[Math.floor(hash(i * 2.7) * FOAM_PAL.length)])); if (m.instanceColor) m.instanceColor.needsUpdate = true; }, []);
  useLayoutEffect(() => { const m = ref.current; if (!m) return; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), c = it as unknown as CartMove, t0: number = it.t0, D: number = it.t1 - it.t0, to = it.to as V3, FALL = 0.5, SPL = 0.55, W: number = it.r ?? 0.13;
    for (let i = 0; i < NB; i++) { const te = t0 + (i / NB) * D, a = t - te, f = i / NB, thick = Math.sin(Math.PI * Math.min(1, 0.12 + f * 0.95)), h = (k: number) => hash(i * 3.31 + k * 7.7) - 0.5; let s = (0.05 + 0.055 * hash(i * 5.1)) * (0.55 + 0.6 * thick), st = 1;
      if (a < 0 || a > FALL + SPL) { M.makeScale(1e-4, 1e-4, 1e-4); M.setPosition(0, -9, 0); m.setMatrixAt(i, M); continue; }
      const tip = it.tipK ? smoothKeys(it.tipK, te) : it.tip ?? 0, A = craterLip(c, tip, te);
      if (a < FALL) { const k = a / FALL; P.set(lerp(A[0], to[0], k) + W * h(1) * (0.6 + 0.6 * k), A[1] + 0.3 * k - (A[1] + 0.3 - to[1]) * k * k + 0.05 * h(2), lerp(A[2], to[2], k) + W * h(3) * (0.6 + 0.6 * k)); st = 1 + 0.7 * k; }
      else { const k = (a - FALL) / SPL, an = 6.283 * hash(i * 9.7), R = 0.1 + 0.34 * easeOutCubic(k); P.set(to[0] + Math.cos(an) * R, Math.max(0.03, to[1] + 0.22 * k - to[1] * 1.15 * k * k), to[2] + Math.sin(an) * R * 0.7); s *= 0.8 * (1 - 0.55 * k); }
      M.compose(P, Q, S.set(s / Math.sqrt(st), s * st, s / Math.sqrt(st))); m.setMatrixAt(i, M); }
    m.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[bead(), M0, NB]} frustumCulled={false} />;
};
const poolTex = (pink: boolean) => tex(`pool${pink}`, 384, 256, (c, _b, W, H) => { c.clearRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); const g = c.createRadialGradient(-W * 0.08, -H * 0.1, 8, 0, 0, W / 2), C = pink ? ["#FFB4D4", "#F27DB2", "#C9508F"] : ["#FF9E84", "#F0452F", "#C22A20"]; g.addColorStop(0, C[0]); g.addColorStop(0.45, C[1]); g.addColorStop(1, C[2]); c.fillStyle = g; c.beginPath();
  for (let i = 0; i <= 72; i++) { const a = (i / 72) * 6.2832, r = 0.86 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 9); c.lineTo(Math.cos(a) * (W / 2 - 6) * r, Math.sin(a) * (H / 2 - 6) * r); } c.closePath(); c.fill(); c.lineWidth = 5; c.strokeStyle = pink ? "rgba(150,40,100,0.5)" : "rgba(120,16,14,0.55)"; c.stroke(); for (let i = 0; i < 22; i++) { c.fillStyle = `rgba(255,235,225,${0.35 + 0.4 * hash(i)})`; c.beginPath(); c.arc((hash(i * 3.1) - 0.5) * W * 0.66, (hash(i * 7.3) - 0.5) * H * 0.6, 3 + 9 * hash(i * 1.9), 0, 7); c.fill(); } c.restore(); }, { repeat: false, bump: false }).map as THREE.Texture;
/** it: at, w, d, t0, dur (grows), pink (soap instead of volcano foam), n (foam heaps on it), yaw */
const Pool: React.FC<ItemProps> = ({ it, t }) => { const p = it.at as V3, k = clamp01((t - (it.t0 ?? -9)) / (it.dur ?? 1)); if (k <= 0) return null; const e = 0.25 + 0.75 * easeOutCubic(k), n: number = it.n ?? 12, m = mat(it.pink ? "#F79CC6" : "#F0553C", { gloss: 50, emissive: it.pink ? "#5A1A3A" : "#3A0B06" });
  return <group position={p} rotation={[0, it.yaw ?? 0, 0]}><mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}><planeGeometry args={[it.w * e, it.d * e]} /><meshBasicMaterial map={poolTex(!!it.pink)} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-5} toneMapped={false} /></mesh>
    {Array.from({ length: n }, (_, i) => { const a = i * 2.4, R = 0.36 * Math.sqrt((i + 0.5) / n), r = (0.02 + 0.04 * hash(i * 4.7)) * e * (1 + 0.06 * Math.sin(t * 3 + i)); return <mesh key={i} position={[Math.cos(a) * R * it.w * e, 0.012 + r * 0.35, Math.sin(a) * R * it.d * e]} scale={[r * 1.3, r * 0.8, r * 1.1]} geometry={bead()} material={m} />; })}</group>; };

// ---------- scoreboard, laptop, smoke ----------
/** it: t0 (the squeak hits), dur, amp: hangs in front of the wall scoreboard and rattles on its bolts */
const Score: React.FC<ItemProps> = ({ it, t }) => { const u = t - (it.t0 ?? 0), D: number = it.dur ?? 1.6, k = u < 0 ? 0 : (it.amp ?? 1) * Math.exp(-u * 0.7) * (1 - smooth((u - D) / 0.5)), jx = 0.075 * k * Math.sin(u * 71), jy = 0.055 * k * Math.sin(u * 93 + 1), r = 0.03 * k * Math.sin(u * 57);
  return <group position={[7.9 + jx, 4.35 + jy, -8.16]} rotation={[0, 0, r]} scale={1.04}><Mesh id="scoreboard" build={(b) => scoreboard(b, 0, 0, 0)} />
    {k > 0.02 ? Array.from({ length: 10 }, (_, i) => { const c = (u * (1.1 + 0.5 * hash(i)) + hash(i * 3.3)) % 1; return <mesh key={i} position={[(hash(i * 7.1) - 0.5) * 3.4, -0.85 - 1.7 * c * c, 0.12]} scale={0.02 + 0.03 * hash(i * 2.1)} geometry={bead()} material={mat("#E9DCC4")} />; }) : null}</group>; };
/** it: from (the hands), to (floor point), t0 (slips), yaw */
const LaptopDrop: React.FC<ItemProps> = ({ it, t, ...r }) => { const A = it.from as V3, B = it.to as V3, u = Math.max(0, t - it.t0), T = 0.42, k = clamp01(u / T), b = clamp01((u - T) / 0.28), y = u < T ? lerp(A[1], B[1], k * k) : B[1] + 0.16 * 4 * b * (1 - b), land = u >= T, rz = land ? lerp(-1.9, -Math.PI, easeOutCubic(b)) : -1.9 * k;
  return <>{land ? <Contact p={[B[0], 0, B[2]]} w={0.55} d={0.42} o={0.75 * (1 - 0.5 * 4 * b * (1 - b))} /> : null}<group position={[lerp(A[0], B[0], k) + 0.12 * b, y + (land ? 0.012 + 0.11 * Math.abs(Math.sin(rz)) : 0), lerp(A[2], B[2], k)]} rotation={[0.3 * k * (1 - b), it.yaw ?? 0.3, rz]}><Laptop {...r} t={0} it={{ kind: "laptop", at: [0, 0, 0], bare: true, spin: 0 }} /></group></>; };
const puffTex = () => tex("wisp", 64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,0.75)"); g.addColorStop(0.6, "rgba(236,232,240,0.35)"); g.addColorStop(1, "rgba(236,232,240,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, { repeat: false, bump: false }).map as THREE.Texture;
/** it: at, n, h (rise), k (size), t0, t1 */
const Smoke: React.FC<ItemProps> = ({ it, t }) => { if (t < (it.t0 ?? -9) || t > (it.t1 ?? 1e9)) return null; const [x, y, z] = it.at as V3, n: number = it.n ?? 7, H: number = it.h ?? 0.5, K: number = it.k ?? 0.12;
  return <>{Array.from({ length: n }, (_, i) => { const c = (t * (0.35 + 0.15 * hash(i * 2.7)) + hash(i * 5.3)) % 1, s = K * (0.5 + 1.3 * c); return <sprite key={i} position={[x + 0.06 * Math.sin(c * 6 + i) + (hash(i) - 0.5) * 0.12, y + H * c, z + 0.02]} scale={[s, s * 1.2, 1]} renderOrder={41}><spriteMaterial map={puffTex()} transparent opacity={0.85 * Math.sin(Math.PI * c)} depthWrite={false} toneMapped={false} /></sprite>; })}</>; };

const scrapeTex = () => tex("scrape5", 256, 64, (c, _b, W, H) => { c.clearRect(0, 0, W, H); for (let i = 0; i < 9; i++) { const y = 6 + i * 6.4; c.strokeStyle = `rgba(38,30,44,${0.35 + 0.4 * hash(i * 2.1)})`; c.lineWidth = 2 + 3 * hash(i * 4.3); c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 32) c.lineTo(x, y + 2.4 * (hash(i + x) - 0.5)); c.stroke(); } }, { repeat: false, bump: false }).map as THREE.Texture;
/** dark scuff lines behind a dragged prop, any direction.  it: from (V3), path (the prop), w, back (starts this far short of the prop) */
const Scrape: React.FC<ItemProps> = ({ it, t }) => { const a = it.from as V3, p = pathAt(it.path!, t), dx = p[0] - a[0], dz = p[2] - a[2], L = Math.hypot(dx, dz) - (it.back ?? 0); if (L < 0.04) return null; const u = (L / Math.hypot(dx, dz)) * 0.5, y = Math.max(a[1], p[1]);
  return <mesh position={[a[0] + dx * u, y + 0.013, a[2] + dz * u]} rotation={[0, Math.atan2(-dz, dx), 0]} scale={[L, 1, it.w ?? 0.36]} renderOrder={2} geometry={geo("flatq", () => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; })}><meshBasicMaterial map={scrapeTex()} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-4} toneMapped={false} /></mesh>; };

// ---------- inked sprites ----------
/** Marcus's sneaker off his foot: drawn by the same function as the one he wears */
const NEON = { shoes: "#FF1F3D", accent: "#FFD9DF", tones: { sole: "#FFFFFF", shoeAccent: "#FFD9DF" } } as unknown as Parameters<typeof shoeFor>[1];
const drawNeon = (c: CanvasRenderingContext2D) => { c.translate(108, 128); shoeFor("sneaker", NEON)(c, 0, 0, 190, 104, 1, 7, {} as never, 0); };
ART.neon_shoe = { w: 330, h: 140, m: 0.135, draw: drawNeon };
ART.foam_glob = { w: 120, h: 120, m: 0.1, draw: (c) => { const L: [number, number, number][] = [[60, 62, 34], [36, 70, 20], [84, 74, 20], [52, 38, 18], [80, 44, 15]]; for (const [x, y, r] of L) { c.beginPath(); c.arc(x, y, r + 5, 0, 7); c.fillStyle = INK; c.fill(); } for (const [x, y, r] of L) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = "#F79CC6"; c.fill(); } for (const [x, y, r] of L) { c.beginPath(); c.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, 7); c.fillStyle = "#FFE6F1"; c.fill(); } } };
ART.ribbon = { w: 220, h: 340, m: 0.3, draw: (c) => { const R = 78, x = 110, y = 100; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 8, y + 40); c.lineTo(x + s * 62, y + 226); c.lineTo(x + s * 32, y + 204); c.lineTo(x + s * 8, y + 232); c.closePath(); c.fillStyle = s < 0 ? "#2F6FC2" : "#3F86DC"; c.fill(); ink(c, 7); }
  c.beginPath(); for (let i = 0; i <= 48; i++) { const a = (i / 48) * 6.2832, r = R * (i % 2 ? 1.06 : 0.92); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fillStyle = "#3F86DC"; c.fill(); ink(c, 7); c.beginPath(); c.arc(x, y, R * 0.62, 0, 7); c.fillStyle = "#F5F9FF"; c.fill(); ink(c, 6); c.fillStyle = "#23508E"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 52px Inter, Arial, sans-serif"; c.fillText("2nd", x, y + 4); } };

registerItem("cart", Cart); registerItem("booth", Booth); registerItem("pour", Pour); registerItem("red_pool", Pool); registerItem("scoreboard", Score); registerItem("laptop_drop", LaptopDrop); registerItem("smoke", Smoke); registerItem("scrape", Scrape);
