// orbit-ai kit (space + energy + data centres). Logged in rules/ACTION-LIBRARY.md ("Added in orbit-ai").
// Rocket (booster legs / fairing clamshell / flame), Plume (launch smoke), Trail, OrbitalDC (core + SolarWing + Radiator + dish + beam),
// Planet (Earth: continents, cloud shell, rotating night side with city lights, atmosphere rim), StarDome, SunDisc, SpaceLights,
// ServerRack (blinking LEDs, blackout `on`, overheat `hot`), PowerStrip + Plug + Socket + Cable (tube with travelling power pulses),
// SparkLoop, SteamPuffs, CoolingTower (hyperboloid lathe + steam), FenceMesh (chain-link), FlipSign (CLOSED -> OPEN), Lever,
// PriceTag (animated slash), Gpu (spinning fans + logo), Phone (answer types out), Beam, Strut, LaunchTower, Inked (inverted-hull ink).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Box, Cyl, Ball, CanvasPlane, INK } from "./toon";
import { V3, lerp, clamp } from "./kit";
import { GlowS, staticTex } from "./extra2";
import { Spark } from "./extra2";
import { LogoTexture } from "./logos";

const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const W8 = "#1e1714";
export const rnd3 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hex = (h: string) => { const x = h.replace("#", ""); const n = parseInt(x, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const mixHex = (a: string, b: string, k: number) => { const A = hex(a), B = hex(b); const c = A.map((v, i) => Math.round(lerp(v, B[i], clamp(k)))); return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""); };

/* ---------- inverted-hull ink outline (uniform thickness along normals) ---------- */
const inkMats = new Map<string, THREE.ShaderMaterial>();
export const inkMat = (w: number, col = INK) => {
  const k = w.toFixed(3) + col; const hit = inkMats.get(k); if (hit) return hit;
  const m = new THREE.ShaderMaterial({ uniforms: { w: { value: w }, col: { value: new THREE.Color(col) } }, side: THREE.BackSide,
    vertexShader: "uniform float w; void main(){ vec3 p = position + normalize(normal) * w; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
    fragmentShader: "uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.0); }" });
  inkMats.set(k, m); return m;
};
// toon mesh + ink hull for any geometry (geometry is created by the caller with useMemo)
export const Inked: React.FC<{ geo: THREE.BufferGeometry; color: string; p?: V3; rot?: V3; s?: number | V3; ink?: number; emissive?: string; ei?: number; side?: THREE.Side; map?: THREE.Texture }> = ({ geo, color, p = [0, 0, 0], rot = [0, 0, 0], s = 1, ink = 0.05, emissive, ei = 0, side, map }) => (
  <group position={p} rotation={rot} scale={s}>
    <mesh geometry={geo}><meshToonMaterial color={color} gradientMap={ramp} emissive={emissive ?? "#000000"} emissiveIntensity={ei} side={side ?? THREE.FrontSide} map={map ?? null} /></mesh>
    {ink > 0 ? <mesh geometry={geo} material={inkMat(ink)} /> : null}
  </group>
);
const geoCache = new Map<string, THREE.BufferGeometry>();
const G = (key: string, make: () => THREE.BufferGeometry) => { const hit = geoCache.get(key); if (hit) return hit; const g = make(); geoCache.set(key, g); return g; };
const cylG = (rt: number, rb: number, h: number, seg = 28, open = false, t0 = 0, tl = Math.PI * 2) => G(`cyl|${rt}|${rb}|${h}|${seg}|${open}|${t0}|${tl}`, () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open, t0, tl));
const coneG = (r: number, h: number, seg = 28, t0 = 0, tl = Math.PI * 2) => G(`cone|${r}|${h}|${seg}|${t0}|${tl}`, () => new THREE.ConeGeometry(r, h, seg, 1, tl < 6.2, t0, tl));
const sphG = (r: number) => G(`sph|${r}`, () => new THREE.SphereGeometry(r, 22, 16));

/* ---------- Strut: toon cylinder between two points (trusses, towers, booms) ---------- */
export const Strut: React.FC<{ a: V3; b: V3; r?: number; color?: string; ink?: number }> = ({ a, b, r = 0.06, color = "#c9ced8", ink = 0.02 }) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = d.length(); if (L < 1e-4) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); const e = new THREE.Euler().setFromQuaternion(q);
  return <Inked geo={cylG(r, r, 1, 8)} color={color} p={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} rot={[e.x, e.y, e.z]} s={[1, L, 1]} ink={ink} />;
};

/* ---------- space lighting: hard sun key + cool ambient + blue Earth bounce from below ---------- */
export const SpaceLights: React.FC<{ sun?: V3; color?: string; i?: number; amb?: number; bounce?: number }> = ({ sun = [-8, 10, 6], color = "#fff4dc", i = 2.4, amb = 0.42, bounce = 0.5 }) => (<>
  <ambientLight color="#8a9cd8" intensity={amb} />
  <directionalLight position={sun} color={color} intensity={i} />
  <directionalLight position={[0, -10, 2]} color="#4f8cff" intensity={bounce} />
  <directionalLight position={[-sun[0], 2, -sun[2]]} color="#a8b8ff" intensity={0.25} />
</>);

/* ---------- StarDome: star sphere around the camera (static texture) ---------- */
export const StarDome: React.FC<{ p?: V3; r?: number; o?: number; band?: boolean }> = ({ p = [0, 0, 0], r = 150, o = 1, band = true }) => {
  const tex = staticTex("stardome2|" + band, [4096, 2048], (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#03040e"); g.addColorStop(0.5, "#070a22"); g.addColorStop(1, "#03040e"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (band) { c.save(); c.translate(W / 2, H / 2); c.rotate(-0.35); const bg = c.createLinearGradient(0, -H * 0.16, 0, H * 0.16); bg.addColorStop(0, "rgba(90,70,160,0)"); bg.addColorStop(0.5, "rgba(120,100,200,.22)"); bg.addColorStop(1, "rgba(90,70,160,0)"); c.fillStyle = bg; c.fillRect(-W, -H * 0.16, W * 2, H * 0.32); c.restore(); }
    for (let i = 0; i < 2600; i++) { const x = rnd3(i) * W, y = rnd3(i + 9000) * H, s = rnd3(i + 500) ** 4 * 2.8 + 0.8, a = 0.35 + rnd3(i + 77) * 0.65; c.fillStyle = `rgba(${rnd3(i + 3) > 0.8 ? "255,220,190" : rnd3(i + 4) > 0.8 ? "190,210,255" : "255,255,250"},${a})`; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
    for (let i = 0; i < 18; i++) { const x = rnd3(i + 31) * W, y = rnd3(i + 61) * H; c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x + 7, y); c.moveTo(x, y - 7); c.lineTo(x, y + 7); c.stroke(); }
  });
  return <mesh position={p} renderOrder={-10}><sphereGeometry args={[r, 48, 24]} /><meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} depthWrite={false} transparent opacity={o} /></mesh>;
};

/* ---------- SunDisc: white-hot disc + layered glow (camera facing) ---------- */
export const SunDisc: React.FC<{ p: V3; r?: number; o?: number }> = ({ p, r = 3, o = 1 }) => (<>
  <GlowS p={p} r={r * 9} color="rgba(255,200,120,1)" o={0.45 * o} />
  <GlowS p={p} r={r * 4} color="rgba(255,240,200,1)" o={0.85 * o} />
  <GlowS p={p} r={r * 1.6} color="rgba(255,255,255,1)" o={o} />
</>);

/* ---------- Planet (Earth): continents, cloud shell, rotating night side with city lights, atmosphere rim ---------- */
const earthTex = () => staticTex("earth8x2", [4096, 2048], (c, W0, H0) => { c.scale(2, 2); const W = W0 / 2, H = H0 / 2;
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#2a6fd6"); g.addColorStop(0.5, "#1c56c4"); g.addColorStop(1, "#2a6fd6"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${rnd3(i) > 0.5 ? "60,140,240" : "20,70,170"},.18)`; c.beginPath(); c.ellipse(rnd3(i + 1) * W, rnd3(i + 2) * H, 40 + rnd3(i + 3) * 120, 10 + rnd3(i + 4) * 30, rnd3(i + 5), 0, 7); c.fill(); }
  const land: [number, number, number, number, number][] = [[300, 300, 200, 150, 1], [420, 600, 110, 190, 2], [1000, 280, 210, 120, 3], [1080, 560, 150, 210, 4], [1500, 300, 300, 150, 5], [1690, 700, 130, 90, 6], [860, 120, 120, 50, 7], [1950, 260, 90, 80, 8], [120, 200, 80, 90, 9], [700, 400, 60, 40, 10]];
  for (let i = 0; i < 34; i++) land.push([rnd3(i + 70) * W, H * 0.2 + rnd3(i + 90) * H * 0.6, 18 + rnd3(i + 110) * 50, 12 + rnd3(i + 130) * 34, 20 + i]);
  for (const [x, y, rx, ry, s] of land) {
    const blob = (sc: number) => { c.beginPath(); for (let k = 0; k <= 60; k++) { const a = (k / 60) * Math.PI * 2, w = 1 + 0.22 * Math.sin(a * 3 + s * 2.1) + 0.12 * Math.sin(a * 7 + s) + 0.06 * Math.sin(a * 13 + s * 3); const px = x + Math.cos(a) * rx * w * sc, py = y + Math.sin(a) * ry * w * sc; k ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); };
    c.fillStyle = "rgba(120,200,255,.35)"; blob(1.08); c.fill();
    c.fillStyle = "#3fae5a"; blob(1); c.fill(); c.strokeStyle = "#1e5a3a"; c.lineWidth = 5; c.stroke();
    c.fillStyle = "#c9a86a"; c.save(); blob(1); c.clip(); c.beginPath(); c.ellipse(x + rx * 0.25, y + ry * 0.1, rx * 0.45, ry * 0.35, s, 0, 7); c.fill(); c.fillStyle = "#2f8f4a"; c.beginPath(); c.ellipse(x - rx * 0.35, y - ry * 0.25, rx * 0.3, ry * 0.3, s, 0, 7); c.fill(); c.restore();
  }
  c.fillStyle = "#f4f8ff"; c.fillRect(0, 0, W, 60); c.fillRect(0, H - 54, W, 54); for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse(i * W / 40, 60, 40, 22, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(i * W / 40 + 20, H - 54, 40, 18, 0, 0, 7); c.fill(); }
});
const cloudTex = () => staticTex("clouds8x2", [4096, 2048], (c, W0, H0) => { c.scale(2, 2); const W = W0 / 2, H = H0 / 2;
  c.clearRect(0, 0, W, H);
  for (let i = 0; i < 220; i++) { const x = rnd3(i + 300) * W, y = H * 0.12 + rnd3(i + 400) * H * 0.76, L = 60 + rnd3(i + 500) * 220, th = 8 + rnd3(i + 600) * 20; c.fillStyle = `rgba(255,255,255,${0.55 + rnd3(i) * 0.4})`;
    for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + k * L * 0.22, y + Math.sin(k + i) * th * 0.6, L * 0.2, th, 0, 0, 7); c.fill(); } }
  for (let i = 0; i < 9; i++) { const x = rnd3(i + 800) * W, y = H * 0.25 + rnd3(i + 900) * H * 0.5; c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 14; c.beginPath(); for (let k = 0; k < 40; k++) { const a = k * 0.32, r = 6 + k * 2.6; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.6); } c.stroke(); }
});
const nightTex = () => staticTex("night8x2", [4096, 2048], (c, W0, H0) => { c.scale(2, 2); const W = W0 / 2, H = H0 / 2;
  c.clearRect(0, 0, W, H); const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "rgba(6,10,40,0)"); g.addColorStop(0.42, "rgba(6,10,40,0)"); g.addColorStop(0.5, "rgba(10,14,50,.78)"); g.addColorStop(0.92, "rgba(10,14,50,.78)"); g.addColorStop(1, "rgba(6,10,40,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { const x = W * (0.5 + rnd3(i + 2000) * 0.42), y = H * (0.18 + rnd3(i + 3000) * 0.64); c.fillStyle = `rgba(255,${200 + Math.round(rnd3(i) * 40)},120,${0.5 + rnd3(i + 1) * 0.5})`; c.beginPath(); c.arc(x, y, 1.2 + rnd3(i + 7) * 2.2, 0, 7); c.fill(); }
});
// pole axis points away from the camera (-z) so a camera above sees the equator; rotY spins the surface, nightRot moves the terminator
export const Planet: React.FC<{ p: V3; r: number; rotY?: number; tilt?: number; night?: number; nightRot?: number; clouds?: number; cloudRot?: number; atm?: number; seg?: number; rot?: V3 }> = ({ p, r, rotY = 0, tilt = 0.2, night = 1, nightRot = 0, clouds = 1, cloudRot = 0, atm = 1, seg = 96, rot }) => (
  <group position={p} rotation={rot ?? [-Math.PI / 2 + tilt, 0, tilt * 0.4]}>
    <mesh rotation={[0, rotY, 0]}><sphereGeometry args={[r, seg, seg / 2]} /><meshToonMaterial map={earthTex()} gradientMap={ramp} /></mesh>
    {clouds > 0 ? <mesh rotation={[0, rotY + cloudRot, 0]}><sphereGeometry args={[r * 1.012, seg, seg / 2]} /><meshToonMaterial map={cloudTex()} gradientMap={ramp} transparent opacity={clouds} depthWrite={false} /></mesh> : null}
    {night > 0 ? <mesh rotation={[0, nightRot, 0]}><sphereGeometry args={[r * 1.018, seg, seg / 2]} /><meshBasicMaterial map={nightTex()} transparent opacity={night} depthWrite={false} /></mesh> : null}
    {atm > 0 ? <><mesh><sphereGeometry args={[r * 1.045, seg, seg / 2]} /><meshBasicMaterial color="#5aa8ff" side={THREE.BackSide} transparent opacity={0.42 * atm} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>
      <mesh><sphereGeometry args={[r * 1.09, seg / 2, seg / 4]} /><meshBasicMaterial color="#2f6bff" side={THREE.BackSide} transparent opacity={0.16 * atm} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh></> : null}
  </group>
);

/* ---------- Rocket: booster (+ interstage, 2nd stage, clamshell fairing), landing legs, grid fins, engine bells, flame ---------- */
export type RocketKind = "falcon" | "glenn";
export const ROCKET_SPEC: Record<RocketKind, { R: number; boost: number; second: number; Rf: number; fcyl: number; fcone: number; body: string; band: string; trim: string }> = {
  falcon: { R: 0.72, boost: 11, second: 3.6, Rf: 1.0, fcyl: 2.0, fcone: 1.8, body: "#f4f4f0", band: "#1b1c22", trim: "#c9ced8" },
  glenn: { R: 1.0, boost: 10.5, second: 3.2, Rf: 1.3, fcyl: 2.6, fcone: 2.3, body: "#eef2f8", band: "#23344f", trim: "#8fa6c8" },
};
export const rocketHeight = (kind: RocketKind = "falcon", stage: "full" | "booster" = "full", s = 1) => { const S = ROCKET_SPEC[kind]; return s * (stage === "booster" ? S.boost + 0.9 : S.boost + 0.9 + S.second + S.fcyl + S.fcone); };
const flameTex = () => staticTex("flame8", [64, 256], (c, W, H) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,255,240,1)"); g.addColorStop(0.18, "rgba(255,230,140,1)"); g.addColorStop(0.5, "rgba(255,140,50,.85)"); g.addColorStop(1, "rgba(255,80,30,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const g2 = c.createLinearGradient(0, 0, W, 0); g2.addColorStop(0, "rgba(0,0,0,1)"); g2.addColorStop(0.5, "rgba(0,0,0,0)"); g2.addColorStop(1, "rgba(0,0,0,1)"); c.globalCompositeOperation = "destination-out"; c.fillStyle = g2; c.fillRect(0, 0, W, H); });
export const Flame: React.FC<{ p: V3; r: number; L: number; t: number; k?: number }> = ({ p, r, L, t, k = 1 }) => {
  if (k <= 0.01) return null; const fl = 1 + 0.08 * Math.sin(t * 61) + 0.05 * Math.sin(t * 37 + 1), len = L * k * fl;
  return (<group position={p}>
    {[0, Math.PI / 2].map((ry, i) => <mesh key={i} position={[0, -len / 2, 0]} rotation={[0, ry, 0]}><planeGeometry args={[r * 2.4 * (0.7 + 0.3 * k), len]} /><meshBasicMaterial map={flameTex()} transparent blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} /></mesh>)}
    <mesh position={[0, -len * 0.2, 0]}><coneGeometry args={[r * 0.75, len * 0.4, 16, 1, true]} /><meshBasicMaterial color="#fff6d8" transparent opacity={0.85 * k} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <GlowS p={[0, -r * 0.6, 0]} r={r * 3.2 * k} color="rgba(255,190,90,1)" o={0.9 * k} />
  </group>);
};
const rocketLabelDraw = (txt: string, col: string) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.clearRect(0, 0, W, H); c.save(); c.translate(W / 2, H / 2); c.rotate(-Math.PI / 2); c.fillStyle = col; c.font = `900 ${Math.round(W * 0.62)}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 0, 4); c.restore(); };
export const Rocket: React.FC<{ p: V3; rot?: V3; s?: number; kind?: RocketKind; stage?: "full" | "booster"; legs?: number; thrust?: number; t?: number; fairing?: number; payload?: React.ReactNode; label?: string; fins?: number; soot?: number }> = ({ p, rot, s = 1, kind = "falcon", stage = "full", legs = 0, thrust = 0, t = 0, fairing = 0, payload, label, fins = 0, soot = 0 }) => {
  const S = ROCKET_SPEC[kind], R = S.R, body = soot > 0 ? mixHex(S.body, "#5a4a3e", soot * 0.7) : S.body;
  const yE = 0.9, yB = yE + S.boost, yS = yB + 0.7, yF = yS + S.second - 0.7;
  const legL = S.boost * 0.42, legA = lerp(Math.PI - 0.04, 0.98, clamp(legs));
  return (<group position={p} rotation={rot} scale={s}>
    {/* engine section + bells */}
    <Inked geo={cylG(R, R * 1.05, yE, 28)} color="#2a2c33" p={[0, yE / 2, 0]} ink={0.03} />
    {[[0, 0], [0.42, 0], [-0.42, 0], [0, 0.42], [0, -0.42]].map(([x, z], i) => <Inked key={i} geo={coneG(0.2 * R / 0.72, 0.5, 14)} color="#3a3d46" p={[x * R / 0.72, 0.05, z * R / 0.72]} ink={0.02} />)}
    {/* booster body + interstage band */}
    <Inked geo={cylG(R, R, S.boost, 32)} color={body} p={[0, yE + S.boost / 2, 0]} ink={0.04} />
    <Inked geo={cylG(R * 1.005, R * 1.005, 0.5, 32)} color={S.band} p={[0, yE + 1.2, 0]} ink={0} />
    {soot > 0 ? <Inked geo={cylG(R * 1.006, R * 1.006, S.boost * 0.45, 32)} color={mixHex(S.body, "#3a2e28", soot)} p={[0, yE + S.boost * 0.3, 0]} ink={0} /> : null}
    <Inked geo={cylG(R, R, 0.7, 32)} color={S.band} p={[0, yB + 0.35, 0]} ink={0.04} />
    {label ? <mesh position={[0, yE + S.boost * 0.56, R + 0.01]}><planeGeometry args={[R * 0.9, S.boost * 0.5]} /><meshBasicMaterial map={staticTex("rlabel|" + label + S.band, [128, 640], rocketLabelDraw(label, S.band))} transparent alphaTest={0.05} /></mesh> : null}
    {/* grid fins (deploy with fins 0..1) */}
    {[0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + Math.PI / 4; return <group key={i} position={[Math.cos(a) * R, yB - 0.4, Math.sin(a) * R]} rotation={[0, -a, 0]}><group rotation={[0, 0, -lerp(0, 1.45, clamp(fins))]}><Box p={[0.32, 0.0, 0]} s={[0.6, 0.06, 0.55]} color="#4a4e58" line={2} /></group></group>; })}
    {/* landing legs: hinged low, folded up against the body (legs=0) -> deployed down-and-out (legs=1) */}
    {[0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2 + Math.PI / 4; return <group key={i} position={[Math.cos(a) * R * 1.02, yE + 0.6, Math.sin(a) * R * 1.02]} rotation={[0, -a, 0]}>
      <group rotation={[0, 0, legA]}><Box p={[0, -legL / 2, 0]} s={[0.16, legL, 0.3]} color="#2a2c33" line={2} /><Box p={[0, -legL, 0]} s={[0.36, 0.08, 0.5]} color="#3a3d46" line={2} /></group>
      {legs > 0.2 ? <Strut a={[0, -0.25, 0]} b={[Math.sin(legA) * legL * 0.55, -0.25 - Math.cos(legA) * legL * 0.55 + 0.3, 0]} r={0.05} color="#6a6e78" /> : null}
    </group>; })}
    {stage === "full" ? <>
      <Inked geo={cylG(R * 0.98, R * 0.98, S.second - 0.7, 32)} color={body} p={[0, yS + (S.second - 0.7) / 2, 0]} ink={0.04} />
      {/* fairing: two half shells hinged at the base edges, open = clamshell */}
      {[0, 1].map((h) => { const sgn = h ? 1 : -1, open = clamp(fairing) * 1.25; return <group key={h} position={[sgn * S.Rf, yF, 0]} rotation={[0, 0, -sgn * open]}><group position={[-sgn * S.Rf, 0, 0]}>
        <Inked geo={cylG(S.Rf, S.Rf, S.fcyl, 28, true, h ? 0 : Math.PI, Math.PI)} color={S.body} p={[0, S.fcyl / 2, 0]} ink={0.04} side={THREE.DoubleSide} />
        <Inked geo={coneG(S.Rf, S.fcone, 28, h ? 0 : Math.PI, Math.PI)} color={S.body} p={[0, S.fcyl + S.fcone / 2, 0]} ink={0.04} side={THREE.DoubleSide} />
        <Box p={[sgn * 0.0, 0.02, 0]} s={[S.Rf * 2 * 0.0 + 0.04, 0.05, 0.05]} color={S.trim} line={1} />
      </group></group>; })}
      <Inked geo={cylG(S.Rf * 0.96, R, 0.35, 28)} color={S.trim} p={[0, yF - 0.17, 0]} ink={0.03} />
      {payload ? <group position={[0, yF, 0]}>{payload}</group> : null}
    </> : <Inked geo={cylG(R * 0.7, R, 0.5, 28)} color="#3a3d46" p={[0, yB + 0.95, 0]} ink={0.03} />}
    <Flame p={[0, 0, 0]} r={R * 0.9} L={7.5} t={t} k={thrust} />
  </group>);
};

/* ---------- Plume: launch smoke rolling out radially from the pad (deterministic puffs) + Trail: smoke left along a path ---------- */
export const Plume: React.FC<{ p: V3; t: number; t0: number; k?: number; spread?: number; n?: number; color?: string; size?: number; life?: number }> = ({ p, t, t0, k = 1, spread = 9, n = 26, color = "#f3ede4", size = 1.6, life = 99 }) => {
  const d = t - t0; if (d <= 0 || d > life + 1.6) return null; const fade = 1 - clamp((d - life) / 1.6);
  return (<group position={p}>{Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + rnd3(i) * 0.5, sp = spread * (0.55 + 0.45 * rnd3(i + 10)), dl = Math.max(0, d - rnd3(i + 20) * 0.25);
    const rr = sp * (1 - Math.exp(-dl * 1.3)), sz = size * (0.35 + 0.9 * (1 - Math.exp(-dl * 1.1))) * (0.7 + 0.5 * rnd3(i + 30)) * k * fade;
    return sz > 0.02 ? <Ball key={i} p={[Math.cos(a) * rr, sz * 0.55 + dl * 0.25 * rnd3(i + 40), Math.sin(a) * rr]} r={sz} color={i % 3 ? color : mixHex(color, "#c9b9a8", 0.5)} ink={0.05} /> : null; })}</group>);
};
export const Trail: React.FC<{ path: (time: number) => V3; t: number; t0: number; dt?: number; n?: number; size?: number; color?: string; life?: number }> = ({ path, t, t0, dt = 0.06, n = 40, size = 0.9, color = "#f3ede4", life = 2.2 }) => (
  <>{Array.from({ length: n }, (_, i) => { const ts = t0 + i * dt, age = t - ts; if (age <= 0 || age > life) return null; const q = path(ts), u = age / life, sz = size * (0.5 + 1.6 * Math.sqrt(u)) * (1 - u * u);
    return sz > 0.02 ? <Ball key={i} p={[q[0] + Math.sin(i * 2.1) * u * 1.2, q[1] - u * 0.6, q[2] + Math.cos(i * 1.7) * u * 1.2]} r={sz} color={i % 2 ? color : mixHex(color, "#d8cfc4", 0.6)} ink={0.04} /> : null; })}</>
);

/* ---------- SteamPuffs: cartoon puffs that rise, grow and shrink away (cooling towers, vents, hot racks) ---------- */
export const SteamPuffs: React.FC<{ p: V3; t: number; amt?: number; n?: number; period?: number; rise?: number; spread?: number; size?: number; color?: string; drift?: number; ink?: number }> = ({ p, t, amt = 1, n = 10, period = 3, rise = 6, spread = 1, size = 1.2, color = "#f4f6fb", drift = 0.6, ink = 0.05 }) => {
  if (amt <= 0.01) return null;
  return (<group position={p}>{Array.from({ length: n }, (_, i) => { const u = ((t / period) + i / n) % 1, r = size * (0.45 + 1.0 * u) * Math.sin(Math.PI * Math.min(1, u * 1.15)) * amt;
    return r > 0.03 ? <Ball key={i} p={[Math.sin(i * 2.4) * spread * (0.4 + u) + drift * u * rise * 0.3, u * rise, Math.cos(i * 1.9) * spread * 0.6 * (0.4 + u)]} r={r} color={i % 3 ? color : mixHex(color, "#c9d0de", 0.5)} ink={ink} /> : null; })}</group>);
};

/* ---------- SolarWing: accordion-folding solar array along +x (deploy 0 = folded stack, 1 = flat), glint sweep, power pulses on the boom ---------- */
const cellTex = () => staticTex("solarcell8", [256, 512], (c, W, H) => {
  c.fillStyle = "#c9ced8"; c.fillRect(0, 0, W, H); const cols = 4, rows = 8, m = 8;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const x = m + k * (W - 2 * m) / cols, y = m + r * (H - 2 * m) / rows, w = (W - 2 * m) / cols - 4, h = (H - 2 * m) / rows - 4;
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, "#2a4fb8"); g.addColorStop(0.55, "#16307e"); g.addColorStop(1, "#203f9e"); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = "rgba(160,190,255,.35)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); c.stroke(); }
  c.strokeStyle = W8; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6);
});
const glintTex = () => staticTex("glint8", [128, 128], (c, W, H) => { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0.3, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,.9)"); g.addColorStop(0.7, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); });
export const SolarWing: React.FC<{ p?: V3; rot?: V3; L?: number; W?: number; n?: number; deploy?: number; t?: number; glint?: number; flow?: number }> = ({ p = [0, 0, 0], rot, L = 9, W = 2.6, n = 6, deploy = 1, t = 0, glint = 0.6, flow = 0 }) => {
  const l = L / n, phi = (1 - clamp(deploy)) * Math.PI * 0.94; let x = 0.4, y = 0; const panels: { c: V3; a: number }[] = [];
  for (let i = 0; i < n; i++) { const a = (i % 2 === 0 ? 1 : -1) * phi / 2, dx = Math.cos(a) * l, dy = Math.sin(a) * l; panels.push({ c: [x + dx / 2, y + dy / 2, 0], a }); x += dx; y += dy; }
  return (<group position={p} rotation={rot}>
    <Strut a={[0, 0, 0]} b={[x, y, 0]} r={0.07} color="#9aa3b5" />
    {panels.map((q, i) => { const gl = glint * Math.pow(Math.max(0, Math.sin(t * 1.4 - i * 0.55)), 10);
      return (<group key={i} position={q.c} rotation={[0, 0, q.a]}>
        <Box p={[0, 0, 0]} s={[l * 0.97, 0.06, W]} color="#2a3550" line={2} />
        <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}><planeGeometry args={[W * 0.98, l * 0.95]} /><meshBasicMaterial map={cellTex()} /></mesh>
        {gl > 0.02 ? <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[l * 0.95, W * 0.98]} /><meshBasicMaterial map={glintTex()} transparent opacity={gl} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh> : null}
      </group>); })}
    {flow > 0 ? Array.from({ length: 5 }, (_, i) => { const u = 1 - ((t * 0.7 + i / 5) % 1); return <GlowS key={i} p={[0.4 + u * (x - 0.4), u * y + 0.12, 0]} r={0.35} color="rgba(255,226,120,1)" o={flow * Math.sin(Math.PI * u)} />; }) : null}
  </group>);
};

/* ---------- Radiator: finned panel extending along +z in the y-z plane (normal = x); heat glow + heat waves shed along +-x ---------- */
const radTex = () => staticTex("radiator8", [512, 256], (c, W, H) => { c.fillStyle = "#d9dde6"; c.fillRect(0, 0, W, H); for (let i = 0; i < 16; i++) { const x = 12 + i * (W - 24) / 16; c.fillStyle = i % 2 ? "#c3c8d4" : "#eef0f5"; c.fillRect(x, 10, (W - 24) / 16, H - 20); c.strokeStyle = "rgba(30,23,20,.5)"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 10); c.lineTo(x, H - 10); c.stroke(); } c.strokeStyle = W8; c.lineWidth = 8; c.strokeRect(4, 4, W - 8, H - 8); });
const heatTex = () => staticTex("radheat8", [512, 256], (c, W, H) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "rgba(255,90,40,1)"); g.addColorStop(0.5, "rgba(255,150,60,1)"); g.addColorStop(1, "rgba(255,80,40,.9)"); c.fillStyle = g; c.fillRect(0, 0, W, H); for (let i = 0; i < 16; i++) { c.fillStyle = "rgba(255,230,160,.5)"; c.fillRect(12 + i * (W - 24) / 16 + 6, 14, 8, H - 28); } });
const waveTex = () => staticTex("heatwave8", [256, 256], (c, W, H) => { c.clearRect(0, 0, W, H); c.lineCap = "round"; for (let k = 0; k < 4; k++) { c.strokeStyle = `rgba(255,${150 + k * 20},80,${0.9 - k * 0.15})`; c.lineWidth = 9; c.beginPath(); for (let x = 10; x <= W - 10; x += 4) { const y = H * (0.2 + k * 0.2) + Math.sin(x * 0.06 + k) * 10; x === 10 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); } });
export const Radiator: React.FC<{ p?: V3; rot?: V3; L?: number; W?: number; heat?: number; t?: number; waves?: number }> = ({ p = [0, 0, 0], rot, L = 6, W = 2.2, heat = 0, t = 0, waves = 1 }) => (
  <group position={p} rotation={rot}>
    <Strut a={[0, 0, 0]} b={[0, 0, 0.6]} r={0.08} color="#9aa3b5" />
    <group position={[0, 0, 0.6 + L / 2]}>
      <Box p={[0, 0, 0]} s={[0.07, W, L]} color="#b8bfcc" line={2} />
      {[1, -1].map((sd) => <mesh key={sd} position={[sd * 0.04, 0, 0]} rotation={[0, sd * Math.PI / 2, 0]}><planeGeometry args={[L * 0.98, W * 0.96]} /><meshBasicMaterial map={radTex()} color={heat > 0 ? mixHex("#ffffff", "#ff5a24", clamp(heat) * 0.85) : "#ffffff"} /></mesh>)}
      {heat > 0.01 ? [1, -1].map((sd) => <mesh key={"h" + sd} position={[sd * 0.05, 0, 0]} rotation={[0, sd * Math.PI / 2, 0]}><planeGeometry args={[L * 0.98, W * 0.96]} /><meshBasicMaterial map={heatTex()} transparent opacity={clamp(heat) * (0.35 + 0.1 * Math.sin(t * 5))} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>) : null}
      {heat > 0.01 ? <GlowS p={[0, 0, 0]} r={L * 0.75} color="rgba(255,120,50,1)" o={0.35 * heat} /> : null}
      {heat > 0.01 && waves > 0 ? [1, -1].flatMap((sd) => Array.from({ length: 4 }, (_, i) => { const u = (t * 0.55 + i / 4) % 1;
        return <mesh key={sd + "w" + i} position={[sd * (0.2 + u * 3.2), 0, 0]} rotation={[0, sd * Math.PI / 2, 0]} scale={[1 + u * 0.4, 1 + u * 0.4, 1]}><planeGeometry args={[L * 0.9, W * 0.9]} /><meshBasicMaterial map={waveTex()} transparent opacity={heat * waves * Math.sin(Math.PI * u) * 0.75} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>; })) : null}
    </group>
  </group>
);

/* ---------- Beam: additive light column from a to b with travelling pulses + impact glow ---------- */
const beamTex = () => staticTex("beam8", [128, 16], (c, W, H) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "rgba(120,220,255,0)"); g.addColorStop(0.35, "rgba(150,235,255,.7)"); g.addColorStop(0.5, "rgba(255,255,255,1)"); g.addColorStop(0.65, "rgba(150,235,255,.7)"); g.addColorStop(1, "rgba(120,220,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); });
export const Beam: React.FC<{ a: V3; b: V3; r?: number; t?: number; o?: number; grow?: number; pulses?: number; rgb?: string }> = ({ a, b, r = 0.35, t = 0, o = 1, grow = 1, pulses = 5, rgb = "170,235,255" }) => {
  const { camera } = useThree(); if (o <= 0.01 || grow <= 0.001) return null;
  const e: V3 = [lerp(a[0], b[0], grow), lerp(a[1], b[1], grow), lerp(a[2], b[2], grow)], d = new THREE.Vector3(e[0] - a[0], e[1] - a[1], e[2] - a[2]), L = d.length();
  const mid = new THREE.Vector3((a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2), dir = d.clone().normalize();
  // billboard around the beam axis: plane spans the axis, faces the camera as much as possible
  const toCam = new THREE.Vector3().subVectors(camera.position, mid), side = new THREE.Vector3().crossVectors(dir, toCam).normalize(), nrm = new THREE.Vector3().crossVectors(side, dir).normalize();
  const m = new THREE.Matrix4().makeBasis(side, dir, nrm), q = new THREE.Quaternion().setFromRotationMatrix(m);
  return (<>
    <mesh position={mid} quaternion={q}><planeGeometry args={[r * 2, L]} /><meshBasicMaterial map={beamTex()} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} /></mesh>
    <mesh position={mid} quaternion={q}><planeGeometry args={[r * 6, L]} /><meshBasicMaterial map={beamTex()} transparent opacity={o * 0.25} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} /></mesh>
    {Array.from({ length: pulses }, (_, i) => { const u = (t * 0.9 + i / pulses) % 1; if (u > grow) return null; return <GlowS key={i} p={[lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]} r={r * 3.5} color={`rgba(${rgb},1)`} o={o * 0.8} />; })}
    {grow >= 0.999 ? <GlowS p={b} r={r * 6 * (1 + 0.1 * Math.sin(t * 20))} color={`rgba(${rgb},1)`} o={o * 0.9} /> : null}
  </>);
};

/* ---------- OrbitalDC: vertical core (racks behind glowing windows, gold caps), solar wings +-x, radiators +-z, Earth-facing dish + beam ---------- */
const coreTex = () => staticTex("dccore8", [512, 512], (c, W, H) => {
  c.fillStyle = "#e9ecf2"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(30,23,20,.35)"; c.lineWidth = 3; for (let i = 1; i < 8; i++) { c.beginPath(); c.moveTo(i * W / 8, 0); c.lineTo(i * W / 8, H); c.stroke(); }
  for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { const x = k * W / 8 + 10, y = 90 + r * 120, w = W / 8 - 20, h = 84; c.fillStyle = "#0e1830"; c.fillRect(x, y, w, h); c.fillStyle = "#1b2a4a"; for (let u = 0; u < 5; u++) c.fillRect(x + 4, y + 6 + u * 16, w - 8, 10); c.strokeStyle = W8; c.lineWidth = 4; c.strokeRect(x, y, w, h); }
  c.fillStyle = "#1e1714"; c.font = "900 34px Inter, Arial"; c.textAlign = "center"; c.fillText("ORBITAL AI · DC-1", W * 0.31, 52); c.fillText("ORBITAL AI · DC-1", W * 0.81, 52);
});
const ledTex = (seed: number) => staticTex("dcled8|" + seed, [512, 512], (c, W, H) => { c.clearRect(0, 0, W, H); for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k++) { const x = k * W / 8 + 10, y = 90 + r * 120, w = W / 8 - 20; for (let u = 0; u < 5; u++) for (let v = 0; v < 4; v++) if (rnd3(seed * 100 + r * 40 + k * 5 + u * 7 + v) > 0.45) { c.fillStyle = rnd3(r + k + u + v + seed) > 0.75 ? "rgba(255,200,90,1)" : "rgba(80,255,190,1)"; c.fillRect(x + 8 + v * (w - 16) / 4, y + 8 + u * 16, 6, 6); } } });
export const OrbitalDC: React.FC<{ p?: V3; rot?: V3; s?: number; t?: number; deploy?: number; heat?: number; flow?: number; glint?: number; lights?: number; dish?: number; beam?: number; radDeploy?: number }> = ({ p = [0, 0, 0], rot, s = 1, t = 0, deploy = 1, heat = 0, flow = 0, glint = 0.6, lights = 1, radDeploy = 1 }) => {
  const H = 6, R = 1.05, blink = 0.5 + 0.5 * Math.sin(t * 5.3);
  return (<group position={p} rotation={rot} scale={s}>
    <Inked geo={cylG(R, R, H, 8)} color="#ffffff" map={coreTex()} ink={0.05} />
    {[0, 1].map((k) => <mesh key={k} rotation={[0, 0, 0]}><cylinderGeometry args={[R * 1.004, R * 1.004, H, 8, 1, true]} /><meshBasicMaterial map={ledTex(k + 1)} transparent opacity={lights * (k ? blink : 1 - blink * 0.6)} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>)}
    <Inked geo={cylG(R * 0.8, R, 0.7, 8)} color="#d9a441" p={[0, H / 2 + 0.35, 0]} ink={0.04} />
    <Inked geo={cylG(R, R * 0.8, 0.7, 8)} color="#d9a441" p={[0, -H / 2 - 0.35, 0]} ink={0.04} />
    <Inked geo={cylG(0.18, 0.18, 1.2, 10)} color="#9aa3b5" p={[0, H / 2 + 1.2, 0]} ink={0.03} />
    <Ball p={[0, H / 2 + 1.9, 0]} r={0.16} color={blink > 0.5 ? "#ff4a4a" : "#7a2a2a"} ink={0.03} />
    {/* Earth-facing dish */}
    <Inked geo={cylG(0.12, 0.12, 0.9, 10)} color="#9aa3b5" p={[0, -H / 2 - 1.1, 0]} ink={0.03} />
    <group position={[0, -H / 2 - 1.55, 0]} rotation={[Math.PI, 0, 0]}><mesh><sphereGeometry args={[1.0, 24, 10, 0, Math.PI * 2, 0, 0.9]} /><meshToonMaterial color="#e9ecf2" gradientMap={ramp} side={THREE.DoubleSide} /></mesh><mesh geometry={G("dishrim", () => new THREE.TorusGeometry(0.78, 0.04, 6, 32))} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.62, 0]}><meshBasicMaterial color={INK} /></mesh></group>
    {/* solar wings on a cross boom at the top third, radiators at the bottom third */}
    <Strut a={[-1.4, 1.4, 0]} b={[1.4, 1.4, 0]} r={0.1} color="#9aa3b5" />
    <SolarWing p={[R, 1.4, 0]} deploy={deploy} t={t} glint={glint} flow={flow} />
    <SolarWing p={[-R, 1.4, 0]} rot={[0, Math.PI, 0]} deploy={deploy} t={t + 1.3} glint={glint} flow={flow} />
    <Radiator p={[0, -1.4, R * 0.6]} L={5 * clamp(radDeploy) + 0.01} heat={heat} t={t} />
    <Radiator p={[0, -1.4, -R * 0.6]} rot={[0, Math.PI, 0]} L={5 * clamp(radDeploy) + 0.01} heat={heat} t={t + 0.7} />
  </group>);
};

/* ---------- ServerRack: cabinet + 1U slots, two crossfading LED layers (cheap blinking), blackout `on`, overheat `hot` ---------- */
const rackFront = () => staticTex("rackfront8", [128, 320], (c, W, H) => { c.fillStyle = "#141824"; c.fillRect(0, 0, W, H); for (let r = 0; r < 12; r++) { const y = 8 + r * (H - 16) / 12, h = (H - 16) / 12 - 4; c.fillStyle = r % 4 === 3 ? "#2c3346" : "#222838"; c.fillRect(8, y, W - 16, h); c.strokeStyle = "#0a0c14"; c.lineWidth = 3; c.strokeRect(8, y, W - 16, h); c.fillStyle = "#3a4258"; for (let k = 0; k < 6; k++) c.fillRect(46 + k * 10, y + h * 0.3, 5, h * 0.4); } });
const rackLeds = (v: number) => staticTex("rackled8|" + v, [128, 320], (c, W, H) => { c.clearRect(0, 0, W, H); for (let r = 0; r < 12; r++) { const y = 8 + r * (H - 16) / 12, h = (H - 16) / 12 - 4; for (let k = 0; k < 3; k++) if (rnd3(v * 97 + r * 7 + k) > 0.35) { c.fillStyle = rnd3(v + r * 3 + k) > 0.8 ? "rgba(255,190,70,1)" : "rgba(70,255,150,1)"; c.beginPath(); c.arc(16 + k * 9, y + h / 2, 3.2, 0, 7); c.fill(); } } });
export const ServerRack: React.FC<{ p: V3; rot?: V3; w?: number; h?: number; d?: number; on?: number; hot?: number; t?: number; seed?: number; body?: string }> = ({ p, rot, w = 1.1, h = 2.7, d = 1.1, on = 1, hot = 0, t = 0, seed = 1, body = "#2b3142" }) => {
  const ph = Math.sin(t * (4 + rnd3(seed) * 5) + seed * 1.7), col = hot > 0 ? mixHex(body, "#b8321e", hot * 0.85) : body;
  return (<group position={p} rotation={rot}>
    <Box p={[0, h / 2, 0]} s={[w, h, d]} color={col} line={3} />
    <mesh position={[0, h / 2, d / 2 + 0.006]}><planeGeometry args={[w * 0.86, h * 0.92]} /><meshBasicMaterial map={rackFront()} color={hot > 0 ? mixHex("#ffffff", "#ff8a5a", hot) : "#ffffff"} /></mesh>
    {on > 0.01 ? [1, 2].map((v) => <mesh key={v} position={[0, h / 2, d / 2 + 0.012]}><planeGeometry args={[w * 0.86, h * 0.92]} /><meshBasicMaterial map={rackLeds((seed % 5) * 2 + v)} transparent opacity={on * (v === 1 ? 0.55 + 0.45 * ph : 0.55 - 0.45 * ph)} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>) : null}
    {on > 0.01 ? <GlowS p={[0, h * 0.5, d / 2 + 0.3]} r={w * 1.1} color="rgba(60,255,160,1)" o={0.1 * on} /> : null}
    {hot > 0.01 ? <GlowS p={[0, h * 0.55, d / 2 + 0.2]} r={w * 1.5} color="rgba(255,90,40,1)" o={0.45 * hot * (0.85 + 0.15 * Math.sin(t * 9 + seed))} /> : null}
    <Box p={[0, h + 0.04, 0]} s={[w + 0.04, 0.08, d + 0.04]} color="#3a4258" line={2} />
  </group>);
};

/* ---------- Cable (tube along a Catmull-Rom curve, optional travelling power pulses), Plug, Socket, PowerStrip, SparkLoop ---------- */
export const curveOf = (pts: V3[]) => new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
export const Cable: React.FC<{ pts: V3[]; r?: number; color?: string; t?: number; pulses?: number; pulseRgb?: string; speed?: number; pulseR?: number; seg?: number; ink?: number; o?: number }> = ({ pts, r = 0.06, color = "#22252e", t = 0, pulses = 0, pulseRgb = "120,255,140", speed = 0.6, pulseR, seg = 64, ink = 0.025, o = 1 }) => {
  const key = pts.map((q) => q.map((v) => v.toFixed(2)).join(",")).join(";");
  const { geo, curve } = useMemo(() => { const curve = curveOf(pts); return { curve, geo: new THREE.TubeGeometry(curve, seg, r, 8, false) }; }, [key, r, seg]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => geo.dispose(), [geo]);
  return (<>
    <Inked geo={geo} color={color} ink={ink} />
    {pulses > 0 ? Array.from({ length: pulses }, (_, i) => { const u = (t * speed + i / pulses) % 1, q = curve.getPointAt(u); return <GlowS key={i} p={[q.x, q.y, q.z]} r={pulseR ?? r * 7} color={`rgba(${pulseRgb},1)`} o={o * Math.sin(Math.PI * u) * 0.95 + 0.05} />; }) : null}
  </>);
};
export const Plug: React.FC<{ p: V3; rot?: V3; s?: number; color?: string }> = ({ p, rot, s = 1, color = "#2b2f3a" }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[0.36, 0.42, 0.26]} color={color} line={2} />
    <Box p={[0, 0.25, 0]} s={[0.3, 0.1, 0.2]} color={mixHex(color, "#000000", 0.3)} line={2} />
    {[-0.08, 0.08].map((x) => <Box key={x} p={[x, -0.3, 0]} s={[0.05, 0.2, 0.1]} color="#e0c060" line={1} />)}
  </group>
);
export const Socket: React.FC<{ p: V3; rot?: V3; s?: number; tag?: string; tagK?: number; plate?: string }> = ({ p, rot, s = 1, tag, tagK = 1, plate = "#f4f1e8" }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[0.8, 1.2, 0.08]} color={plate} line={3} />
    {[0.25, -0.25].map((y) => <group key={y}><Box p={[0, y, 0.05]} s={[0.5, 0.42, 0.04]} color={mixHex(plate, "#b8b0a0", 0.4)} line={2} />{[-0.09, 0.09].map((x) => <Box key={x} p={[x, y + 0.03, 0.075]} s={[0.05, 0.14, 0.02]} color="#1b1c22" line={0} />)}</group>)}
    {tag && tagK > 0.01 ? <group position={[0.38, 0.5, 0.08]} rotation={[0, 0, -0.25 + Math.sin(tagK * 9) * 0.06 * (1 - tagK)]} scale={tagK}>
      <mesh position={[0.22, -0.18, 0.01]}><planeGeometry args={[0.6, 0.32]} /><meshBasicMaterial map={staticTex("socktag|" + tag, [192, 100], (c, W, H) => { c.fillStyle = "#e5233a"; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, 14); c.fill(); c.strokeStyle = W8; c.lineWidth = 7; c.stroke(); c.fillStyle = "#fff"; c.font = "900 54px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(tag, W / 2, H / 2 + 3); })} transparent alphaTest={0.05} /></mesh>
    </group> : null}
  </group>
);
export const SparkLoop: React.FC<{ p: V3; t: number; period?: number; phase?: number; s?: number; on?: number }> = ({ p, t, period = 0.55, phase = 0, s = 0.5, on = 1 }) => {
  if (on <= 0) return null; const t0 = Math.floor((t + phase) / period) * period - phase;
  return <><Spark p={p} t={t} t0={t0} dur={0.18} s={s} /><Spark p={[p[0] + 0.1, p[1], p[2]]} t={t} t0={t0 - period} dur={0.18} s={s * 0.8} /></>;
};
// power strip lying on the floor along x: n outlets, plugs standing in them, cables curling back (-z)
export const PowerStrip: React.FC<{ p: V3; rot?: V3; n?: number; t?: number; spark?: number; color?: string; plugs?: number; cableColors?: string[]; glow?: number; s?: number; cableLen?: number }> = ({ p, rot, n = 6, t = 0, spark = 1, color = "#f2f0ea", plugs, cableColors = ["#22252e", "#2f3a5a", "#3a2a2a", "#22252e", "#3a3a22", "#2a3a2a"], glow = 0, s = 1, cableLen = 3 }) => {
  const L = n * 0.5 + 0.4, np = plugs ?? n;
  return (<group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0.12, 0]} s={[L, 0.24, 0.55]} color={color} line={3} />
    <Box p={[L / 2 - 0.25, 0.27, 0]} s={[0.22, 0.08, 0.22]} color={glow > 0 ? "#ff4a3a" : "#c03a2e"} line={2} />
    {glow > 0 ? <GlowS p={[L / 2 - 0.25, 0.35, 0]} r={0.5} color="rgba(255,80,60,1)" o={glow} /> : null}
    {Array.from({ length: n }, (_, i) => { const x = -L / 2 + 0.35 + i * 0.5; return <group key={i}>
      <Box p={[x, 0.245, 0]} s={[0.34, 0.02, 0.34]} color="#d8d4c8" line={1} />
      {i < np ? <><Plug p={[x, 0.5, 0]} s={0.75} color={cableColors[i % cableColors.length]} />
        <Cable pts={[[x, 0.72, 0], [x, 1.0, -0.15], [x + Math.sin(i * 1.7) * 0.4, 0.4, -0.9], [x + Math.sin(i * 2.3) * 1.2, 0.08, -cableLen * 0.6], [x + Math.sin(i) * 2, 0.08, -cableLen]]} r={0.05} color={cableColors[i % cableColors.length]} seg={28} /></> : null}
    </group>; })}
    {spark > 0 ? <SparkLoop p={[-L / 2 + 0.35 + 0.5 * Math.floor(n / 2), 0.55, 0.15]} t={t} s={0.3 * spark} /> : null}
  </group>);
};

/* ---------- CoolingTower: hyperboloid concrete shell (lathe) + rim + leg ring, steam puffs from the top ---------- */
const towerTex = () => staticTex("tower8", [512, 256], (c, W, H) => { c.fillStyle = "#cfc8bb"; c.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(${rnd3(i) > 0.5 ? "90,80,70" : "255,255,250"},${0.05 + rnd3(i + 1) * 0.08})`; c.fillRect(rnd3(i + 2) * W, rnd3(i + 3) * H * 0.4, 3 + rnd3(i + 4) * 8, H * (0.2 + rnd3(i + 5) * 0.6)); } for (let k = 0; k < 6; k++) { c.fillStyle = "rgba(60,50,40,.12)"; c.fillRect(0, k * H / 6, W, 2); } });
export const CoolingTower: React.FC<{ p: V3; R?: number; H?: number; t?: number; steam?: number; rust?: number }> = ({ p, R = 3, H = 9, t = 0, steam = 0, rust = 0 }) => {
  const geo = useMemo(() => { const y0 = 0.72 * H, a = 0.6 * R, cc = y0 / Math.sqrt((R / a) ** 2 - 1); const pts: THREE.Vector2[] = []; for (let i = 0; i <= 18; i++) { const y = (i / 18) * H; pts.push(new THREE.Vector2(a * Math.sqrt(1 + ((y - y0) / cc) ** 2), y)); } return new THREE.LatheGeometry(pts, 40); }, [R, H]);
  const top = 0.6 * R * Math.sqrt(1 + ((H - 0.72 * H) / (0.72 * H / Math.sqrt((1 / 0.6) ** 2 - 1))) ** 2);
  const col = rust > 0 ? mixHex("#ffffff", "#c8a888", rust) : "#ffffff";
  return (<group position={p}>
    <mesh geometry={geo}><meshToonMaterial map={towerTex()} color={col} gradientMap={ramp} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={geo} material={inkMat(0.07)} />
    <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} geometry={G("trim" + top.toFixed(2), () => new THREE.TorusGeometry(top, 0.08, 6, 40))}><meshBasicMaterial color={INK} /></mesh>
    <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[R * 1.02, R * 1.04, 0.5, 40, 1, true]} /><meshToonMaterial color="#6a645c" gradientMap={ramp} side={THREE.DoubleSide} /></mesh>
    <SteamPuffs p={[0, H - 0.2, 0]} t={t} amt={steam} n={12} period={3.4} rise={H * 1.1} spread={top * 0.6} size={top * 0.95} drift={0.8} />
  </group>);
};

/* ---------- FenceMesh (chain-link) + FlipSign (front -> back) + Lever ---------- */
const chainTex = () => staticTex("chain8", [128, 128], (c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "rgba(190,198,212,1)"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W / 2, 0); c.lineTo(W, H / 2); c.lineTo(W / 2, H); c.closePath(); c.stroke(); c.strokeStyle = "rgba(60,64,80,.7)"; c.lineWidth = 1.2; c.stroke(); });
export const FenceMesh: React.FC<{ p: V3; w: number; h?: number; rot?: V3; post?: string; cell?: number }> = ({ p, w, h = 3.6, rot, post = "#8a93a6", cell = 0.3 }) => {
  const tex = useMemo(() => { const t = chainTex().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / cell, h / cell); t.needsUpdate = true; return t; }, [w, h, cell]);
  const posts = Math.max(2, Math.round(w / 3) + 1);
  return (<group position={p} rotation={rot}>
    <mesh position={[0, h / 2, 0]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} transparent alphaTest={0.3} side={THREE.DoubleSide} /></mesh>
    {Array.from({ length: posts }, (_, i) => <Cyl key={i} p={[-w / 2 + (i * w) / (posts - 1), h / 2 + 0.1, 0]} rt={0.07} h={h + 0.2} color={post} line={2} />)}
    <Cyl p={[0, h, 0]} rt={0.05} h={w} rot={[0, 0, Math.PI / 2]} color={post} line={2} />
  </group>);
};
export const FlipSign: React.FC<{ p: V3; rot?: V3; w?: number; h?: number; front: string; back: string; flip?: number; frontBg?: string; backBg?: string; swing?: number }> = ({ p, rot, w = 1.8, h = 0.8, front, back, flip = 0, frontBg = "#e5233a", backBg = "#2fbf5a", swing = 0 }) => {
  const draw = (txt: string, bg: string) => (c: CanvasRenderingContext2D, W: number, H: number) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = "#ffffff"; c.lineWidth = 10; c.strokeRect(16, 16, W - 32, H - 32); c.strokeStyle = W8; c.lineWidth = 12; c.strokeRect(6, 6, W - 12, H - 12); c.fillStyle = "#fff"; c.font = `900 ${Math.round(H * 0.5)}px Inter, Arial`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, W / 2, H / 2 + 4); };
  return (<group position={p} rotation={rot}>
    <group rotation={[swing, 0, 0]}>
      <group position={[0, -h / 2 - 0.1, 0]} rotation={[flip * Math.PI, 0, 0]}>
        <Box p={[0, 0, 0]} s={[w + 0.06, h + 0.06, 0.05]} color="#3a3d4a" line={2} />
        <mesh position={[0, 0, 0.03]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={staticTex("fsign|" + front + frontBg, [384, 170], draw(front, frontBg))} /></mesh>
        <mesh position={[0, 0, -0.03]} rotation={[Math.PI, 0, 0]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={staticTex("fsign|" + back + backBg, [384, 170], draw(back, backBg))} /></mesh>
      </group>
    </group>
    {[-1, 1].map((sd) => <Cyl key={sd} p={[sd * w * 0.35, -0.05, 0]} rt={0.018} h={0.2} color="#c9ced8" line={1} />)}
  </group>);
};
export const Lever: React.FC<{ p: V3; rot?: V3; k?: number; s?: number; box?: string }> = ({ p, rot, k = 0, s = 1, box = "#3d6a8a" }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0.7, 0]} s={[1.2, 1.4, 0.6]} color={box} line={3} />
    <Box p={[0, 1.15, 0.31]} s={[0.9, 0.28, 0.02]} color="#f4f1e8" line={2} />
    <mesh position={[0, 1.15, 0.33]}><planeGeometry args={[0.86, 0.26]} /><meshBasicMaterial map={staticTex("leverlbl", [256, 80], (c, W, H) => { c.fillStyle = "#f4f1e8"; c.fillRect(0, 0, W, H); c.font = "900 44px Inter, Arial"; c.textBaseline = "middle"; c.textAlign = "left"; c.fillStyle = "#c8102e"; c.fillText("OFF", 14, H / 2 + 2); c.textAlign = "right"; c.fillStyle = "#1f8a4a"; c.fillText("ON", W - 14, H / 2 + 2); })} /></mesh>
    <Box p={[0, 0.62, 0.32]} s={[0.24, 0.6, 0.06]} color="#2a2c33" line={2} />
    <group position={[0, 0.62, 0.38]} rotation={[0, 0, lerp(0.75, -0.75, clamp(k))]}>
      <Cyl p={[0, 0.6, 0]} rt={0.06} h={1.2} color="#c9ced8" line={2} />
      <Ball p={[0, 1.25, 0]} r={0.16} color="#e5233a" ink={0.04} />
    </group>
  </group>
);

/* ---------- PriceTag: hanging tag, price slashed by a red stroke (slash 0..1), new price stamped (stamp 0..1) ---------- */
export const PriceTag: React.FC<{ p: V3; rot?: V3; s?: [number, number]; from: string; to: string; slash?: number; stamp?: number; head?: string }> = ({ p, rot, s = [3.2, 1.9], from, to, slash = 0, stamp = 0, head = "COST TO ORBIT" }) => (
  <CanvasPlane p={p} rot={rot} s={s} px={[640, 380]} draw={(c, W, H) => {
    c.clearRect(0, 0, W, H); c.fillStyle = "#ffe8a8"; c.strokeStyle = W8; c.lineWidth = 12;
    c.beginPath(); c.moveTo(120, 10); c.lineTo(W - 14, 10); c.lineTo(W - 14, H - 10); c.lineTo(120, H - 10); c.lineTo(10, H / 2); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#1e1714"; c.beginPath(); c.arc(70, H / 2, 20, 0, 7); c.fill(); c.fillStyle = "#ffe8a8"; c.beginPath(); c.arc(70, H / 2, 11, 0, 7); c.fill();
    c.fillStyle = "#7a5a2a"; c.font = "900 42px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(head, W / 2 + 50, 58);
    c.fillStyle = "#1e1714"; c.font = `900 ${stamp > 0.5 ? 104 : 150}px Inter, Arial`; c.fillText(from, W / 2 + 50, stamp > 0.5 ? 150 : 205);
    if (slash > 0) { const k = clamp(slash); c.strokeStyle = "#e5233a"; c.lineWidth = 24; c.lineCap = "round"; const x0 = 170, y0 = stamp > 0.5 ? 205 : 280, x1 = W - 60, y1 = stamp > 0.5 ? 95 : 130; c.beginPath(); c.moveTo(x0, y0); c.lineTo(lerp(x0, x1, k), lerp(y0, y1, k)); c.stroke(); }
    if (stamp > 0.01) { const sc = stamp < 0.5 ? 0 : 1 + 0.35 * (1 - clamp((stamp - 0.5) * 2)); c.save(); c.translate(W / 2 + 50, 290); c.rotate(-0.08); c.scale(sc, sc); c.fillStyle = "#1f9a4a"; c.font = "900 120px Inter, Arial"; c.strokeStyle = "#fff"; c.lineWidth = 10; c.strokeText(to, 0, 0); c.fillText(to, 0, 0); c.restore(); }
  }} />
);

/* ---------- Gpu: graphics card (shroud, two spinning fans, green accent, gold fingers, logo on the top edge) ---------- */
const fanTex = () => staticTex("fan8", [256, 256], (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#15171d"; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 4, 0, 7); c.fill(); c.fillStyle = "#3a3e4a"; for (let i = 0; i < 9; i++) { c.save(); c.translate(W / 2, H / 2); c.rotate(i * Math.PI * 2 / 9); c.beginPath(); c.moveTo(18, -6); c.quadraticCurveTo(70, -40, 112, -10); c.lineTo(108, 14); c.quadraticCurveTo(70, -6, 18, 10); c.closePath(); c.fill(); c.restore(); } c.fillStyle = "#22252e"; c.beginPath(); c.arc(W / 2, H / 2, 26, 0, 7); c.fill(); c.strokeStyle = "#76b900"; c.lineWidth = 4; c.stroke(); });
export const Gpu: React.FC<{ p: V3; rot?: V3; s?: number; t?: number; spin?: number; glow?: number; brand?: string; shake?: number }> = ({ p, rot, s = 1, t = 0, spin = 1, glow = 0, brand = "nvidia", shake = 0 }) => {
  const jx = shake * Math.sin(t * 71) * 0.015, jy = shake * Math.cos(t * 63) * 0.012;
  return (<group position={[p[0] + jx, p[1] + jy, p[2]]} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[2.2, 0.95, 0.32]} color="#2a2d36" line={3} />
    <Box p={[0, -0.02, -0.2]} s={[2.15, 0.9, 0.08]} color="#1d3a2a" line={2} />
    <Box p={[-0.3, -0.53, -0.2]} s={[1.1, 0.12, 0.06]} color="#e0b04a" line={1} />
    <Box p={[0, 0.49, 0.0]} s={[2.2, 0.05, 0.33]} color="#76b900" line={1} />
    {glow > 0 ? <GlowS p={[0, 0.5, 0.2]} r={1.6} color="rgba(118,185,0,1)" o={0.5 * glow} /> : null}
    {[-0.55, 0.55].map((x, i) => <mesh key={x} position={[x, 0, 0.17]} rotation={[0, 0, -t * spin * 14 * (i ? 1.1 : 1)]}><circleGeometry args={[0.38, 32]} /><meshBasicMaterial map={fanTex()} transparent alphaTest={0.05} /></mesh>)}
    {[-0.55, 0.55].map((x) => <mesh key={"r" + x} position={[x, 0, 0.165]} geometry={G("fanrim", () => new THREE.TorusGeometry(0.39, 0.03, 6, 32))}><meshBasicMaterial color="#9aa3b5" /></mesh>)}
    <LogoTexture brand={brand} p={[0.62, 0.36, 0.165]} w={0.62} variant="full" tone="colorDark" />
    <Box p={[0.85, 0.52, 0]} s={[0.3, 0.12, 0.16]} color="#15171d" line={1} />
  </group>);
};

/* ---------- Phone: handset with a chat screen; the answer bubble types out from t0 (cps chars/s), screen glow ---------- */
export const Phone: React.FC<{ p: V3; rot?: V3; s?: number; t: number; t0: number; q?: string; a?: string; cps?: number; glow?: number; case?: string }> = ({ p, rot, s = 1, t, t0, q = "", a = "", cps = 30, glow = 0, case: kase = "#1b1c22" }) => (
  <group position={p} rotation={rot} scale={s}>
    <Box p={[0, 0, 0]} s={[0.9, 1.8, 0.1]} color={kase} line={3} />
    <CanvasPlane p={[0, 0, 0.056]} s={[0.8, 1.68]} px={[300, 630]} draw={(c, W, H) => {
      c.fillStyle = "#0f1424"; c.fillRect(0, 0, W, H); c.fillStyle = "#1a2240"; c.fillRect(0, 0, W, 70); c.fillStyle = "#fff"; c.font = "800 26px Inter, Arial"; c.textAlign = "center"; c.fillText("AI · from orbit", W / 2, 46);
      c.fillStyle = "#ffd23a"; c.beginPath(); c.arc(32, 36, 12, 0, 7); c.fill();
      const wrap = (txt: string, x: number, y: number, mw: number, lh: number, col: string, bg: string, right: boolean) => { c.font = "800 31px Inter, Arial"; const ws = txt.split(" "), ls: string[] = []; let cur = ""; for (const w of ws) { const tr = cur ? cur + " " + w : w; if (c.measureText(tr).width > mw - 24 && cur) { ls.push(cur); cur = w; } else cur = tr; } if (cur) ls.push(cur); if (!ls.length) return y; const bw = Math.min(mw, Math.max(...ls.map((l) => c.measureText(l).width)) + 28), bh = ls.length * lh + 18, bx = right ? W - 14 - bw : 14; c.fillStyle = bg; c.beginPath(); c.roundRect(bx, y, bw, bh, 18); c.fill(); c.fillStyle = col; c.textAlign = "left"; ls.forEach((l, i) => c.fillText(l, bx + 14, y + 32 + i * lh)); return y + bh + 14; };
      let y = 96; if (q) y = wrap(q, 0, y, W * 0.84, 38, "#fff", "#2f6bff", true);
      const n = Math.floor(clamp((t - t0) * cps, 0, a.length)); if (t >= t0) { y = wrap(a.slice(0, n) + (n < a.length ? "▍" : ""), 0, y, W * 0.9, 38, "#14182a", "#e9ecf5", false); }
      if (t >= t0 - 0.6 && n === 0) { c.fillStyle = "#e9ecf5"; c.beginPath(); c.roundRect(14, y, 90, 44, 18); c.fill(); for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(30,30,50,${0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * 9 - i))})`; c.beginPath(); c.arc(38 + i * 20, y + 22, 6, 0, 7); c.fill(); } }
      c.fillStyle = "#1a2240"; c.fillRect(0, H - 64, W, 64); c.fillStyle = "#2a3358"; c.beginPath(); c.roundRect(14, H - 52, W - 28, 40, 20); c.fill();
    }} />
    {glow > 0 ? <GlowS p={[0, 0, 0.2]} r={1.5} color="rgba(170,230,255,1)" o={glow} /> : null}
  </group>
);

/* ---------- LaunchTower: square lattice tower (posts + X-bracing + platforms) with a swing arm ---------- */
export const LaunchTower: React.FC<{ p: V3; h?: number; w?: number; color?: string; arm?: number; armLen?: number; armY?: number; rotY?: number }> = ({ p, h = 16, w = 1.8, color = "#c8402e", arm = 0, armLen = 3, armY, rotY = 0 }) => {
  const levels = Math.round(h / 1.6), dy = h / levels, c4: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  return (<group position={p} rotation={[0, rotY, 0]}>
    {c4.map(([x, z], i) => <Strut key={i} a={[x * w / 2, 0, z * w / 2]} b={[x * w / 2, h, z * w / 2]} r={0.09} color={color} />)}
    {Array.from({ length: levels }, (_, l) => c4.map(([x, z], i) => { const [x2, z2] = c4[(i + 1) % 4]; const y0 = l * dy, y1 = (l + 1) * dy; return <React.Fragment key={l + "-" + i}>
      <Strut a={[x * w / 2, y0, z * w / 2]} b={[x2 * w / 2, y1, z2 * w / 2]} r={0.045} color={color} ink={0.012} />
      <Strut a={[x * w / 2, y1, z * w / 2]} b={[x2 * w / 2, y1, z2 * w / 2]} r={0.05} color={color} ink={0.012} />
    </React.Fragment>; }))}
    <Box p={[0, h + 0.1, 0]} s={[w + 0.4, 0.2, w + 0.4]} color="#3a3d46" line={2} />
    <group position={[w / 2, armY ?? h * 0.75, 0]} rotation={[0, -arm * 1.2, 0]}><Box p={[armLen / 2, 0, 0]} s={[armLen, 0.35, 0.6]} color="#9aa3b5" line={2} /></group>
  </group>);
};
