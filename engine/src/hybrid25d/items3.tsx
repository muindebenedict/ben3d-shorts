// Act 3 hero items (registry.ts): "wedge" (tiny wooden wedge that cracks in half), "bucket" (open bucket of pink bubble mix that
// tips), "flood" (the pink tidal wave spreading over the waxed floor), "bubbles" (giant drifting soap bubbles), "hoop" (bubble hoop
// with a soap film). All motion is a pure function of t; geometry and textures are built once.
import React from "react";
import * as THREE from "three";
import { registerItem, ItemProps } from "./registry";
import { pathAt } from "./performance";
import type { V3 } from "./runtime";
import { SetBatch } from "./sets/kit3d";
import { SetMeshes } from "./sets/SetMeshes";
import { mat, woodM, paintM, rbox, tex } from "./sets/school/look";
import { clamp01, easeOutCubic, hash, lerp, smooth } from "./motion";

export const PINK = "#F27DB2";
const keyed = (ks: { t: number; v: number }[] | undefined, t: number, d = 0) => { if (!ks?.length) return d; let v = ks[0].v; for (let i = 0; i < ks.length - 1; i++) if (t >= ks[i].t) v = lerp(ks[i].v, ks[i + 1].v, smooth((t - ks[i].t) / Math.max(1e-3, ks[i + 1].t - ks[i].t))); return v; };
const MAKE = new Map<string, () => SetBatch>();
const Mesh: React.FC<{ id: string; build: (b: SetBatch) => void }> = ({ id, build }) => { let m = MAKE.get(id); if (!m) { m = () => { const b = new SetBatch(); build(b); return b; }; MAKE.set(id, m); } return <SetMeshes make={m} mode="decal" id={`item:${id}`} />; };
const GEO = new Map<string, THREE.BufferGeometry>(), geo = (k: string, f: () => THREE.BufferGeometry) => { let g = GEO.get(k); if (!g) { g = f(); GEO.set(k, g); } return g; };
const MATS = new Map<string, THREE.Material>(), once = (k: string, f: () => THREE.Material) => { let m = MATS.get(k); if (!m) { m = f(); MATS.set(k, m); } return m; };
const softDot = () => tex("softdot3", 64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(30,22,60,0.85)"); g.addColorStop(1, "rgba(30,22,60,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }, { repeat: false, bump: false }).map as THREE.Texture;
export const Contact: React.FC<{ p: V3; w: number; d: number; o: number }> = ({ p, w, d, o }) => <mesh position={[p[0], p[1] + 0.006, p[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><planeGeometry args={[w, d]} /><meshBasicMaterial map={softDot()} transparent opacity={o} depthWrite={false} polygonOffset polygonOffsetFactor={-3} toneMapped={false} /></mesh>;

// ---------- wedge ----------
/** a wooden wedge prism: thick end at +x (downhill), thin edge at -x; `half` = one of the two pieces after the split */
const wedgeGeo = (half = 0) => { const s = new THREE.Shape(); s.moveTo(-0.085, 0); s.lineTo(0.085, 0); s.lineTo(0.085, 0.062); s.closePath(); const w = half ? 0.036 : 0.072, g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); return g; };
/** it: at (floor point under the middle of the wedge), a (ramp angle), slope (m down per m of +x), crack (t), dir (+1: thick end downhill at +x) */
const Wedge: React.FC<ItemProps> = ({ it, t }) => {
  const [x, y, z] = it.at as V3, a: number = it.a ?? 0, cr: number = it.crack ?? 1e9, u = t - cr, sl: number = it.slope ?? 0, wood = woodM("#C9934E", 2);
  const floorAt = (X: number) => Math.max(0, y - (X - x) * sl);
  if (u < 0) { const shake = it.strain ? 0.004 * Math.sin(t * 60) * clamp01((t - (it.strain as number)) * 3) : 0;
    return <><Contact p={[x, y, z]} w={0.26} d={0.16} o={0.8} /><mesh geometry={geo("wedge0", () => wedgeGeo())} material={wood} position={[x + shake, y + 0.002, z]} rotation={[0, 0, -a]} /></>; }
  // split: two halves fly apart (±z), skid downhill and tumble; splinters spray from the crack line
  const pieces = [-1, 1].map((s) => { const T = Math.min(u, 1.6), X = x + 0.55 * T + 0.12 * s * T, vy = 1.3, Y0 = y + 0.03 + vy * T - 4.9 * T * T, Y = Math.max(floorAt(X) + 0.02, Y0), Z = z + s * (0.04 + 0.6 * easeOutCubic(clamp01(T / 0.9)));
    return <mesh key={s} geometry={geo("wedgeH", () => wedgeGeo(1))} material={wood} position={[X, Y, Z]} rotation={[s * 7 * T, 3 * T, -a + s * 9 * Math.min(T, 0.8)]} />; });
  const spl = Array.from({ length: 14 }, (_, i) => { const T = Math.min(u, 1.2), ang = 6.283 * hash(i * 3.1), v = 0.5 + 0.9 * hash(i * 7.7), X = x + Math.cos(ang) * v * T * 0.6 + 0.2 * T, Y = Math.max(floorAt(X) + 0.005, y + 0.05 + (1.4 + hash(i) * 1.6) * T - 4.9 * T * T), Z = z + Math.sin(ang) * v * T * 0.6;
    return <mesh key={`s${i}`} position={[X, Y, Z]} rotation={[i + 9 * T, i * 2 + 7 * T, i * 0.7]} material={wood} geometry={geo("splinter", () => new THREE.BoxGeometry(0.05, 0.006, 0.008))} scale={0.6 + hash(i * 5.3)} />; });
  return <><Contact p={[x + 0.3 * Math.min(u, 1), floorAt(x), z]} w={0.4} d={0.3} o={0.45 * Math.max(0, 1 - u)} />{pieces}{spl}</>;
};

// ---------- bucket ----------
export const pinkTopTex = () => tex("pinkmix", 256, 256, (c, _b, W, H) => { const g = c.createRadialGradient(W * 0.4, H * 0.38, 10, W / 2, H / 2, W / 2); g.addColorStop(0, "#FFC2DD"); g.addColorStop(0.55, PINK); g.addColorStop(1, "#C24C86"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { const x = W * hash(i * 2.3), y = H * hash(i * 5.9), r = 5 + 12 * hash(i * 1.7); c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } }, { repeat: false, bump: false }).map as THREE.Texture;
const buildBucket = (b: SetBatch) => { const body = paintM("#F4F1EA"), band = paintM("#2F79C2");
  b.geo(body, new THREE.CylinderGeometry(0.21, 0.17, 0.36, 28, 1, true), [0, 0.18, 0]); b.geo(mat("#E3DED3", { side: THREE.DoubleSide }), new THREE.CylinderGeometry(0.205, 0.165, 0.35, 28, 1, true), [0, 0.18, 0]);
  b.geo(body, new THREE.CylinderGeometry(0.17, 0.17, 0.012, 28), [0, 0.006, 0]); b.geo(band, new THREE.TorusGeometry(0.212, 0.012, 6, 32), [0, 0.355, 0], [Math.PI / 2, 0, 0]); b.geo(band, new THREE.CylinderGeometry(0.2, 0.195, 0.07, 28, 1, true), [0, 0.27, 0]);
  b.geo(mat("#8A929C", { gloss: 60 }), new THREE.TorusGeometry(0.2, 0.008, 6, 24, Math.PI), [0, 0.36, 0], [0, Math.PI / 2, 0]); };
export const makeBucketMesh = () => { const b = new SetBatch(); buildBucket(b); return b; };
/** it: at (base centre), tip (t when the elbow clips it), dir (yaw of the fall, rad: 0 = +x), slow (time stretch, 1 = real), drop (crate height: falls off onto the floor) */
const Bucket: React.FC<ItemProps> = ({ it, t }) => {
  const [x, y, z] = it.at as V3, t0: number = it.tip ?? 1e9, sl: number = it.slow ?? 1, d: number = it.dir ?? 0, drop: number = it.drop ?? 0, u = Math.max(0, (t - t0) / sl);
  const wob = t < t0 ? 0 : 0.18 * Math.exp(-u * 3) * Math.sin(u * 22) * clamp01(1 - u / 0.4), lean = clamp01((u - 0.25) / 0.7), ang = 1.62 * smooth(lean) + wob, fall = clamp01((u - 0.7) / 0.45), off = 0.21 + 0.25 * fall;
  const yy = y - drop * fall * fall + 0.02 * Math.sin(Math.PI * fall), lvl = 0.3 * (1 - clamp01((u - 0.45) / 0.9));
  const c = Math.cos(d), s = Math.sin(d), piv: V3 = [x + c * 0.2 + c * off * fall, yy, z - s * 0.2 - s * off * fall];
  return <><Contact p={[x, y, z]} w={0.55} d={0.5} o={0.75 * (1 - fall)} /><group position={piv} rotation={[0, d, 0]}><group rotation={[0, 0, -ang]}><group position={[-0.2, 0, 0]}>
    <Mesh id="bucket" build={buildBucket} />
    {lvl > 0.02 ? <mesh position={[0, 0.02 + lvl, 0]} rotation={[-Math.PI / 2, 0, ang]} material={once("pinktop", () => new THREE.MeshLambertMaterial({ map: pinkTopTex(), emissive: "#5A1A3A" }))}><circleGeometry args={[0.165 + 0.13 * lvl, 28]} /></mesh> : null}
  </group></group></group>
    {u > 0.3 && u < 2.6 ? Array.from({ length: 9 }, (_, i) => { const k = (u * 2.2 + i / 9) % 1, sx = 0.35 + 0.5 * k, Y = Math.max(0.03, yy + 0.32 - 2.4 * k * k * (0.5 + drop)); return <mesh key={i} position={[x + c * (0.42 + 0.55 * k), Y, z - s * (0.42 + 0.55 * k) + 0.05 * Math.sin(i * 2)]} scale={[0.07 * sx + 0.04, 0.05, 0.08]} material={once("pinkgoo", () => new THREE.MeshLambertMaterial({ color: PINK, emissive: "#5A1A3A" }))} geometry={geo("ball", () => new THREE.SphereGeometry(1, 12, 9))} />; }) : null}</>;
};

// ---------- flood ----------
const floodTex = () => tex("pinkflood", 512, 256, (c, _b, W, H) => { c.clearRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); const g = c.createRadialGradient(-W * 0.1, 0, 10, 0, 0, W / 2); g.addColorStop(0, "rgba(246,140,190,0.96)"); g.addColorStop(0.8, "rgba(240,118,176,0.94)"); g.addColorStop(1, "rgba(200,70,140,0.9)");
  c.fillStyle = g; c.beginPath(); for (let i = 0; i <= 64; i++) { const a = (i / 64) * 6.283, r = 1 + 0.05 * Math.sin(a * 7) + 0.03 * Math.sin(a * 13 + 1); c.lineTo(Math.cos(a) * (W / 2 - 8) * r * 0.97, Math.sin(a) * (H / 2 - 8) * r * 0.95); } c.closePath(); c.fill(); c.lineWidth = 6; c.strokeStyle = "rgba(160,40,110,0.55)"; c.stroke();
  for (let i = 0; i < 9; i++) { c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 5; c.lineCap = "round"; const y = -H * 0.32 + (i / 9) * H * 0.64, x = -W * 0.3 + hash(i * 3.3) * W * 0.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30 + 60 * hash(i), y); c.stroke(); } c.restore(); }, { repeat: false, bump: false }).map as THREE.Texture;
/** it: at (where the mix lands), t0, dur (spread time), dir (yaw of travel, rad: 0 = +x), len, w (final size), n (suds) */
const Flood: React.FC<ItemProps> = ({ it, t }) => {
  const [x, y, z] = it.at as V3, t0: number = it.t0 ?? 0, u = clamp01((t - t0) / (it.dur ?? 2)); if (t < t0) return null;
  const e = easeOutCubic(u), L = 0.3 + (it.len ?? 4) * e, Wd = 0.3 + (it.w ?? 2.2) * (0.35 + 0.65 * e), d: number = it.dir ?? 0, c = Math.cos(d), s = Math.sin(d), cx = x + c * L * 0.42, cz = z - s * L * 0.42, lip = 0.075 * (1 - u) + 0.012;
  const bub = once("floodbub", () => new THREE.MeshLambertMaterial({ color: "#FFFFFF", emissive: "#B07090", transparent: true, opacity: 0.8 })), ball = geo("ball", () => new THREE.SphereGeometry(1, 12, 9));
  return <group>
    <mesh position={[cx, y + 0.012, cz]} rotation={[-Math.PI / 2, 0, d]} renderOrder={3}><planeGeometry args={[L, Wd]} /><meshBasicMaterial map={floodTex()} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-4} toneMapped={false} /></mesh>
    {/* the front lip of the wave: a rolling pink ridge that flattens as it spreads */}
    {Array.from({ length: 11 }, (_, i) => { const k = i / 10 - 0.5, F = L * 0.88 - 0.1 * Math.abs(k) * L * 0.3, px = x + c * F + s * k * Wd * 0.9, pz = z - s * F + c * k * Wd * 0.9; return <mesh key={i} position={[px, y + lip * 0.45, pz]} scale={[0.16, lip, Wd * 0.11]} rotation={[0, d, 0]} geometry={ball} material={once("pinkgoo", () => new THREE.MeshLambertMaterial({ color: PINK, emissive: "#5A1A3A" }))} />; })}
    {Array.from({ length: it.n ?? 22 }, (_, i) => { const a = hash(i * 3.7), b = hash(i * 5.1) - 0.5, F = a * L * 0.8, r = (0.018 + 0.03 * hash(i * 9.1)) * (1 + 0.08 * Math.sin(t * 5 + i)); return <mesh key={`b${i}`} position={[x + c * F + s * b * Wd * 0.7, y + 0.015 + r * 0.6, z - s * F + c * b * Wd * 0.7]} scale={r} geometry={ball} material={bub} renderOrder={12} />; })}
  </group>;
};

// ---------- giant bubbles ----------
const bubbleTex = () => tex("bubble3", 256, 256, (c, _b, W, H) => { c.clearRect(0, 0, W, H); const g = c.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W / 2 - 4); g.addColorStop(0, "rgba(255,255,255,0.02)"); g.addColorStop(0.75, "rgba(190,230,255,0.18)"); g.addColorStop(0.92, "rgba(255,170,220,0.55)"); g.addColorStop(1, "rgba(120,200,255,0.0)"); c.fillStyle = g; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 3, 0, 7); c.fill();
  c.lineWidth = 5; for (const [a0, a1, col] of [[3.6, 4.5, "rgba(255,255,255,0.95)"], [0.4, 1.1, "rgba(150,220,255,0.7)"], [1.6, 2.4, "rgba(255,190,120,0.55)"]] as [number, number, string][]) { c.strokeStyle = col; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 14, a0, a1); c.stroke(); } c.fillStyle = "rgba(255,255,255,0.95)"; c.beginPath(); c.ellipse(W * 0.34, H * 0.3, 16, 9, -0.7, 0, 7); c.fill(); }, { repeat: false, bump: false }).map as THREE.Texture;
/** it: at (where they are blown from), n, r (radius), drift [dx, dz] per second, rise (m/s), t0, life */
const Bubbles: React.FC<ItemProps> = ({ it, t }) => {
  const [x, y, z] = it.at as V3, n: number = it.n ?? 6, R: number = it.r ?? 0.22, life: number = it.life ?? 4.5, [dx, dz] = (it.drift as [number, number]) ?? [0.25, 0.05], rise: number = it.rise ?? 0.22, m = once("bubblemat", () => new THREE.SpriteMaterial({ map: bubbleTex(), transparent: true, depthWrite: false, toneMapped: false })) as THREE.SpriteMaterial;
  return <>{Array.from({ length: n }, (_, i) => { const c = t / life + hash(i * 4.1), k = c - Math.floor(c), gen = Math.floor(c), r = R * (0.55 + 0.7 * hash(i * 2.9 + gen)) * Math.min(1, k * 6), w = 1 + 0.06 * Math.sin(t * 4 + i * 2), pop = k > 0.94 ? 0 : 1;
    return pop ? <sprite key={i} material={m} renderOrder={40} position={[x + dx * k * life + 0.3 * Math.sin(k * 5 + i), y + rise * k * life + 0.08 * Math.sin(t * 1.7 + i), z + dz * k * life + 0.4 * (hash(i * 7.3 + gen) - 0.5)]} scale={[2 * r * w, 2 * r / w, 1]} /> : null; })}</>;
};

// ---------- bubble hoop ----------
/** it: path (centre of the ring), roll [{t,v}] (tilt about z), film [{t,v}] 0..1 (soap film in the ring), drip (pink strings below) */
const Hoop: React.FC<ItemProps> = ({ it, t }) => {
  const p = pathAt(it.path!, t), roll = keyed(it.roll, t, 0), f = keyed(it.film, t, 0), R = 0.19;
  return <group position={p} rotation={[0, it.yaw ?? 0.3, roll]}>
    <mesh material={mat("#F48FB8", { gloss: 70 })} geometry={geo("hoopring", () => new THREE.TorusGeometry(R, 0.012, 8, 40))} />
    <mesh material={mat("#7FD0F0", { gloss: 60 })} position={[0, R + 0.3, 0]} geometry={geo("hoopstick", () => new THREE.CylinderGeometry(0.012, 0.012, 0.6, 10))} />
    {f > 0.02 ? <mesh renderOrder={30}><circleGeometry args={[R - 0.005, 36]} /><meshBasicMaterial color="#FFD3EA" transparent opacity={0.28 * f} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh> : null}
    {it.drip ? [0, 1, 2].map((i) => { const k = (t * 1.3 + i / 3) % 1; return <mesh key={i} position={[-0.08 + i * 0.08, -R - 0.03 - 0.5 * k * k, 0]} scale={[0.018, 0.03 + 0.02 * k, 0.018]} geometry={geo("ball", () => new THREE.SphereGeometry(1, 12, 9))} material={once("pinkgoo", () => new THREE.MeshLambertMaterial({ color: PINK, emissive: "#5A1A3A" }))} />; }) : null}
  </group>;
};

// ---------- Sam's thermos on the table ----------
const buildThermos = (b: SetBatch) => { const blue = mat("#3F8FB8", { gloss: 55, reflect: 0.15 }), tape = mat("#C9D2DC", { gloss: 80, reflect: 0.35 });
  b.geo(blue, new THREE.CylinderGeometry(0.045, 0.045, 0.24, 24), [0, 0.12, 0]); b.geo(mat("#E9EDF2", { gloss: 50 }), new THREE.CylinderGeometry(0.05, 0.05, 0.05, 24), [0, 0.265, 0]);
  b.geo(tape, new THREE.CylinderGeometry(0.0475, 0.0475, 0.05, 24, 1, true), [0, 0.12, 0]); b.geo(mat("#5B6470"), new THREE.CylinderGeometry(0.048, 0.048, 0.004, 24, 1, true), [0, 0.146, 0]); b.geo(mat("#5B6470"), new THREE.CylinderGeometry(0.048, 0.048, 0.004, 24, 1, true), [0, 0.094, 0]); };
/** it: at (tabletop point): the silver-taped thermos from Act 2, so props can hide behind it */
export const Thermos3D: React.FC<ItemProps> = ({ it }) => { const p = it.at as V3; return <><Contact p={p} w={0.16} d={0.12} o={0.8} /><group position={p}><Mesh id="thermos3d" build={buildThermos} /></group></>; };
registerItem("thermos3d", Thermos3D);
void rbox;
registerItem("wedge", Wedge); registerItem("bucket", Bucket); registerItem("flood", Flood); registerItem("bubbles", Bubbles); registerItem("hoop", Hoop);
