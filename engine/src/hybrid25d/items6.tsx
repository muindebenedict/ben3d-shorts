// Act 5-6 items (registry.ts): "potato_toaster" = the winning project: potatoes, wires, a small clock and a chrome toaster that pops
// (it: at, pop); sprites mosquito (two wing frames), pack_bruised (your bag after the cart), ribbon_gold. All motion is a pure function of t.
import React from "react";
import * as THREE from "three";
import { registerItem, ItemProps } from "./registry";
import type { V3 } from "./runtime";
import { INK } from "./palette";
import { ink } from "./draw";
import { SetBatch } from "./sets/kit3d";
import { SetMeshes } from "./sets/SetMeshes";
import { mat, chrome, rbox, strut, quad, contact, tex } from "./sets/school/look";
import { fairTable } from "./sets/school/GymA";
import { ART } from "./parts/school";
import { clamp01, easeOutBack } from "./motion";

const face = () => tex("potatoclock", 256, 128, (c, _b, W, H) => { c.fillStyle = "#1E2A22"; c.fillRect(0, 0, W, H); c.fillStyle = "#8CFF9E"; c.font = "900 84px Inter, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("3:14", W / 2, H / 2 + 5); }, { repeat: false, bump: false }).map as THREE.CanvasTexture;
const tag = () => tex("potatotag", 512, 256, (c, _b, W, H) => { c.fillStyle = "#FFFDF5"; c.fillRect(0, 0, W, H); c.fillStyle = "#8E5A2E"; c.fillRect(0, 0, W, 40); c.fillStyle = "#5A3820"; c.font = "900 82px Inter, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("POTATO", W / 2, 104); c.fillText("POWER", W / 2, 194); }, { repeat: false, bump: false }).map as THREE.CanvasTexture;
const T = 0.78, TOAST: V3 = [0.42, T, 0.1];
const build = () => { const b = new SetBatch(); fairTable(b, 0, 0, 1.9, 0.75, T, "#E0A03A");
  const P: [number, number, number][] = [[-0.62, 0.16, 0.2], [-0.36, 0.2, -0.3], [-0.1, 0.15, 0.5]], sk = mat("#B98A52", { gloss: 20 }), eye = mat("#8A6236"), zinc = mat("#C9D1DB", { gloss: 70 }), cu = mat("#D07A3E", { gloss: 70 });
  for (const [x, z, a] of P) { b.geo(sk, new THREE.SphereGeometry(0.1, 24, 18), [x, T + 0.075, z], [0, a, 0], [1.3, 0.78, 0.9]); for (const [dx, dy] of [[-0.05, 0.1], [0.05, 0.05], [0.0, 0.03]]) b.geo(eye, new THREE.SphereGeometry(0.011, 8, 6), [x + dx, T + dy, z + 0.086], [0, 0, 0], [1.4, 0.8, 0.5]); strut(b, zinc, [x - 0.06, T + 0.1, z], [x - 0.06, T + 0.19, z], 0.012, true); strut(b, cu, [x + 0.06, T + 0.1, z], [x + 0.06, T + 0.19, z], 0.014, true); contact(b, [x, T + 0.002, z], 0.32, 0.24, 0.6); }
  const wire = (a: V3, c: V3, col: string, h = 0.1) => { const g = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + c[0]) / 2, Math.max(a[1], c[1]) + h, (a[2] + c[2]) / 2), new THREE.Vector3(...c)), 20, 0.008, 8); b.geo(mat(col, { gloss: 50 }), g, [0, 0, 0]); };
  wire([-0.56, T + 0.19, 0.16], [-0.42, T + 0.19, 0.2], "#D9362E"); wire([-0.3, T + 0.19, 0.2], [-0.16, T + 0.19, 0.15], "#2B2B33"); wire([-0.04, T + 0.19, 0.15], [0.2, T + 0.12, 0.12], "#D9362E", 0.16); wire([-0.68, T + 0.19, 0.16], [0.2, T + 0.09, 0.02], "#2B2B33", 0.26);
  b.geo(mat("#3A4452"), rbox(0.28, 0.16, 0.08, 0.02, 3), [-0.38, T + 0.33, -0.12]); b.geo(mat("#3A4452"), rbox(0.05, 0.26, 0.05, 0.01), [-0.38, T + 0.13, -0.13]); b.geo(mat("#ffffff", { t: { map: face() }, emissive: "#2A5A34" }), quad(0.23, 0.11), [-0.38, T + 0.33, -0.079]); contact(b, [-0.38, T + 0.002, -0.13], 0.2, 0.16, 0.6);
  b.geo(chrome(), rbox(0.4, 0.27, 0.24, 0.06, 5), [TOAST[0], T + 0.155, TOAST[2]]); b.geo(mat("#2B2B33"), rbox(0.42, 0.045, 0.26, 0.02, 3), [TOAST[0], T + 0.024, TOAST[2]]); b.geo(mat("#22222A"), rbox(0.29, 0.012, 0.04, 0.005), [TOAST[0], T + 0.289, TOAST[2] + 0.045]); b.geo(mat("#22222A"), rbox(0.29, 0.012, 0.04, 0.005), [TOAST[0], T + 0.289, TOAST[2] - 0.045]); b.geo(mat("#D9362E", { gloss: 60 }), rbox(0.04, 0.03, 0.06, 0.01), [TOAST[0] - 0.215, T + 0.13, TOAST[2]]); contact(b, [TOAST[0], T + 0.002, TOAST[2]], 0.52, 0.36, 0.8);
  b.box(mat("#FFFDF5"), [0.02, T + 0.52, -0.3], [0.86, 0.44, 0.02]); b.geo(mat("#ffffff", { t: { map: tag() } }), quad(0.82, 0.41), [0.02, T + 0.52, -0.288]); for (const s of [-1, 1]) b.box(mat("#C79A62"), [0.02 + s * 0.36, T + 0.15, -0.31], [0.03, 0.32, 0.02]);
  return b; };
const slice = () => tex("toastslice", 128, 128, (c, _b, W) => { c.clearRect(0, 0, W, W); c.beginPath(); c.moveTo(18, 124); c.lineTo(18, 60); c.quadraticCurveTo(0, 16, 40, 10); c.quadraticCurveTo(64, 2, 88, 10); c.quadraticCurveTo(128, 16, 110, 60); c.lineTo(110, 124); c.closePath(); c.fillStyle = "#B9713A"; c.fill(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.ellipse(64, 66, 34, 42, 0, 0, 7); c.fillStyle = "#EDB870"; c.fill(); }, { repeat: false, bump: false }).map as THREE.Texture;
const Toaster: React.FC<ItemProps> = ({ it, t }) => { const [x, y, z] = it.at as V3, u = t - (it.pop ?? 1e9), k = clamp01(u / 0.5), up = u < 0 ? 0.0 : 0.1 * easeOutBack(clamp01(u / 0.18)) + 0.36 * 4 * k * (1 - k);
  return <group position={[x, y, z]} rotation={[0, it.yaw ?? 0, 0]}><SetMeshes make={build} mode="decal" id="item:potato_toaster" />{[0.045, -0.045].map((dz, i) => <mesh key={i} position={[TOAST[0], T + 0.25 + up * (i ? 0.85 : 1), TOAST[2] + dz]} rotation={[0, 0, (i ? 0.2 : -0.16) * Math.sin(Math.PI * k)]}><planeGeometry args={[0.2, 0.2]} /><meshBasicMaterial map={slice()} transparent alphaTest={0.4} side={THREE.DoubleSide} toneMapped={false} /></mesh>)}</group>; };
registerItem("potato_toaster", Toaster);

ART.mosquito = { w: 260, h: 220, m: 0.17, frames: 2, draw: (c, f) => { const up = f ? -1 : 0.25; c.lineCap = "round";
  for (const s of [0, 1]) { c.save(); c.translate(132 + s * 10, 96); c.rotate(-0.5 + s * 0.5 + 0.35 * up); c.beginPath(); c.ellipse(0, -48, 17, 50, 0, 0, 7); c.fillStyle = "rgba(214,234,250,0.92)"; c.fill(); ink(c, 6); c.restore(); }
  c.beginPath(); for (const [x, k] of [[104, -26], [128, -4], [150, 22]] as [number, number][]) { c.moveTo(x, 122); c.lineTo(x + k, 156); c.lineTo(x + k * 1.7 - 4, 206); } ink(c, 7);
  c.beginPath(); c.ellipse(168, 122, 52, 17, 0.2, 0, 7); c.fillStyle = "#6E5A78"; c.fill(); ink(c, 7); c.beginPath(); for (const x of [156, 178, 200]) { c.moveTo(x, 108 + (x - 150) * 0.16); c.lineTo(x - 5, 134 + (x - 150) * 0.16); } ink(c, 5);
  c.beginPath(); c.arc(112, 108, 25, 0, 7); c.fillStyle = "#836C90"; c.fill(); ink(c, 7); c.beginPath(); c.arc(78, 112, 21, 0, 7); c.fillStyle = "#836C90"; c.fill(); ink(c, 7); c.beginPath(); c.moveTo(60, 118); c.lineTo(14, 146); ink(c, 7);
  for (const x of [66, 84]) { c.beginPath(); c.arc(x, 100, 13, 0, 7); c.fillStyle = "#FFFFFF"; c.fill(); ink(c, 5); c.beginPath(); c.arc(x - 3, 102, 5, 0, 7); c.fillStyle = INK; c.fill(); } } };
const PACK = ART.pack;
ART.pack_bruised = { ...PACK, draw: (c, f) => { c.save(); PACK.draw(c, f); c.restore(); // two bandages, a purple bruise and tread marks
  c.save(); c.translate(158, 214); c.beginPath(); c.ellipse(0, 0, 52, 36, 0.3, 0, 7); c.fillStyle = "rgba(108,62,140,0.55)"; c.fill(); c.beginPath(); c.ellipse(4, 4, 28, 18, 0.3, 0, 7); c.fillStyle = "rgba(70,40,110,0.5)"; c.fill(); c.restore();
  const plaster = (x: number, y: number, r: number) => { c.save(); c.translate(x, y); c.rotate(r); c.beginPath(); c.roundRect(-52, -17, 104, 34, 16); c.fillStyle = "#F2C79A"; c.fill(); ink(c, 6); c.fillStyle = "#FBE6CC"; c.fillRect(-18, -13, 36, 26); c.fillStyle = "#C98F5C"; for (const s of [-1, 1]) for (const dy of [-6, 6]) { c.beginPath(); c.arc(s * 34, dy, 3, 0, 7); c.fill(); } c.restore(); };
  plaster(238, 326, 0.7); plaster(238, 326, -0.8); plaster(172, 392, 0.12);
  c.save(); c.globalAlpha = 0.6; c.strokeStyle = "#1F2A34"; c.lineWidth = 7; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(276, 150 + i * 17); c.lineTo(312, 142 + i * 17); c.stroke(); } c.restore(); } };
const RIB = ART.ribbon;
if (RIB) ART.ribbon_gold = { ...RIB, draw: (c, f) => { c.save(); c.filter = "none"; RIB.draw(c, f); c.restore(); const x = 110, y = 100; c.save(); c.globalCompositeOperation = "source-atop"; c.fillStyle = "rgba(244,176,28,0.82)"; c.fillRect(0, 0, 220, 340); c.restore(); c.beginPath(); c.arc(x, y, 48, 0, 7); c.fillStyle = "#FFFBEA"; c.fill(); ink(c, 6); c.fillStyle = "#9A6A08"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 52px Inter, Arial, sans-serif"; c.fillText("1st", x, y + 4); } };
