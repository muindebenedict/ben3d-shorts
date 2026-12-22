// More reusable 3D hero items (registry.ts), first used in Act 2 of the friction episode: "school_chair" (tips and slides),
// "laptop" (spinning blueprint on the screen), "fire_leaf" (corridor door leaf), "locker_open" (swinging locker door),
// "glider_ramp" (cardboard ramp + magnet glider), plus the sprite art "pen" and "sole_lift". Pure functions of t.
import React from "react";
import * as THREE from "three";
import { registerItem, ItemProps } from "./registry";
import { pathAt } from "./performance";
import type { V3 } from "./runtime";
import { INK } from "./palette";
import { SetBatch } from "./sets/kit3d";
import { SetMeshes } from "./sets/SetMeshes";
import { mat, paintM, chrome, steel, rbox, quad, extrude, strut, dark, TT } from "./sets/school/look";
import { chairParts, LOCKER_G } from "./sets/school/kitA2";
import { ART } from "./parts/school";
import { ink, fillInk, band, C2 } from "./draw";
import { lerp, smooth } from "./motion";
import { RAMP3, rampTop } from "./itemMath";

const keyed = (ks: { t: number; v: number }[] | undefined, t: number, d = 0) => { if (!ks?.length) return d; let v = ks[0].v; for (let i = 0; i < ks.length - 1; i++) if (t >= ks[i].t) v = lerp(ks[i].v, ks[i + 1].v, smooth((t - ks[i].t) / Math.max(1e-3, ks[i + 1].t - ks[i].t))); return v; };
const MAKE = new Map<string, () => SetBatch>();
const Mesh: React.FC<{ id: string; build: (b: SetBatch) => void }> = ({ id, build }) => { let m = MAKE.get(id); if (!m) { m = () => { const b = new SetBatch(); build(b); return b; }; MAKE.set(id, m); } return <SetMeshes make={m} mode="decal" id={`item:${id}`} />; };
let blobT: THREE.CanvasTexture | null = null;
const blob = () => { if (blobT) return blobT; const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d")!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(30,19,30,0.95)"); g.addColorStop(0.5, "rgba(30,19,30,0.6)"); g.addColorStop(1, "rgba(30,19,30,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); blobT = new THREE.CanvasTexture(cv); return blobT; };
/** soft contact shadow under a moving prop (floor or tabletop): props never float */
const Contact: React.FC<{ p: V3; w: number; d: number; o?: number }> = ({ p, w, d, o = 0.7 }) => <mesh position={[p[0], p[1] + 0.006, p[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}><planeGeometry args={[w, d]} /><meshBasicMaterial map={blob()} transparent opacity={o} depthWrite={false} polygonOffset polygonOffsetFactor={-5} toneMapped={false} /></mesh>;

/** it: path (floor point under the seat), tilt [{t,v}] (rad, + = tips back over the rear legs), col */
const Chair: React.FC<ItemProps> = ({ it, t }) => { const p = pathAt(it.path!, t), a = keyed(it.tilt, t), col = it.col ?? "#E07A35";
  return <><Contact p={[p[0] - 0.02 - 0.12 * Math.sin(a), p[1], p[2]]} w={0.86} d={0.7} o={0.62} /><Contact p={[p[0] - 0.22, p[1], p[2]]} w={0.24} d={0.56} o={0.85} /><group position={[p[0] - 0.22, p[1], p[2]]} rotation={[0, 0, a]}><group position={[0.22, 0, 0]}><Mesh id={`chair${col}`} build={(b) => chairParts(b, 0, 0, col, false)} /></group></group></>; };

// ---------- laptop with a turning wire blueprint ----------
const NF = 30, SCREEN = new Map<string, THREE.CanvasTexture>();
export const drawBlueprint = (c: C2, W: number, H: number, a: number, boom: number) => { const k = W / 640; c.fillStyle = "#0F2C5C"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(120,190,240,0.24)"; c.lineWidth = 1.5 * k; for (let x = 0; x <= 640; x += 32) { c.beginPath(); c.moveTo(x * k, 0); c.lineTo(x * k, H); c.stroke(); } for (let y = 0; y <= 400; y += 32) { c.beginPath(); c.moveTo(0, y * k); c.lineTo(W, y * k); c.stroke(); }
  const P = (r: number, y: number, q: number) => { const g = q + a, z = Math.sin(g) * r; return [(320 + Math.cos(g) * r) * k, (y + z * 0.26) * k, z] as const; }, R = [[178, 330], [138, 262], [96, 196], [52, 136], [40, 122]];
  c.lineWidth = 3 * k; for (const [r, y] of R) { c.strokeStyle = "#8FE3FF"; c.beginPath(); for (let i = 0; i <= 40; i++) { const p = P(r * (1 + 0.05 * Math.sin(i * 1.9)), y, (i / 40) * 6.2832); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke(); }
  for (let j = 0; j < 14; j++) { const q = (j / 14) * 6.2832; c.beginPath(); R.forEach(([r, y], i) => { const p = P(r, y, q); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); const front = Math.sin(q + a) > 0; c.strokeStyle = front ? "#D6F6FF" : "rgba(120,200,240,0.38)"; c.lineWidth = (front ? 3 : 1.8) * k; c.stroke(); }
  for (let j = 0; j < 4; j++) { const q = j * 1.57 + 0.4; c.beginPath(); for (let i = 0; i < 4; i++) { const p = P(R[3 - i][0] * 1.03, R[3 - i][1], q + 0.12 * Math.sin(i * 2)); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.strokeStyle = "#FF8A4C"; c.lineWidth = (Math.sin(q + a) > 0 ? 9 : 3) * k; c.lineCap = "round"; c.stroke(); }
  for (let i = 0; i < 13; i++) { const u = (boom + i / 13) % 1, d = ((i * 37) % 11) / 5 - 1, x = 320 + d * 92 * u, y = 118 - 150 * u + 128 * u * u; c.beginPath(); c.arc(x * k, y * k, (9 - 5 * u) * k, 0, 7); c.fillStyle = i % 3 ? "#FF8A4C" : "#FFD24A"; c.fill(); }
  c.strokeStyle = "#FFFFFF"; c.lineWidth = 3 * k; c.beginPath(); c.moveTo(556 * k, 122 * k); c.lineTo(556 * k, 348 * k); c.moveTo(544 * k, 122 * k); c.lineTo(568 * k, 122 * k); c.moveTo(544 * k, 348 * k); c.lineTo(568 * k, 348 * k); c.stroke(); c.fillStyle = "#FFFFFF"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `900 ${34 * k}px Inter, Arial, sans-serif`; c.fillText("6 FT", 590 * k, 235 * k); c.textAlign = "left"; c.font = `900 ${30 * k}px Inter, Arial, sans-serif`; c.fillText("VOLCANO 3D", 20 * k, 32 * k); };
const screenTex = (f: number) => { const k = `bp${f}`; let x = SCREEN.get(k); if (x) return x; const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 640; drawBlueprint(cv.getContext("2d")!, 1024, 640, (f / NF) * 6.2832, f / NF); x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; SCREEN.set(k, x); return x; };
/** it: at (tabletop point), yaw, spin (turns per second), k (scale) */
export const Laptop: React.FC<ItemProps> = ({ it, t }) => { const at = it.at as V3, f = Math.floor((((t * (it.spin ?? 0.16)) % 1) + 1) * NF) % NF;
  return <>{it.bare ? null : <Contact p={at} w={0.56} d={0.44} o={0.8} />}<group position={at} rotation={[0, it.yaw ?? 0, 0]} scale={it.k ?? 1}><Mesh id="laptop" build={(b) => { const m = steel("#C7CED8"), k = mat("#2B3246", { gloss: 30 }); b.geo(m, rbox(0.4, 0.016, 0.27, 0.007), [0, 0.009, 0.05]); b.box(k, [0, 0.0175, 0.02], [0.35, 0.002, 0.13], [0, 0, 0], 1, false); b.box(mat("#AEB6C2"), [0, 0.0175, 0.135], [0.11, 0.002, 0.065], [0, 0, 0], 1, false); b.geo(m, rbox(0.4, 0.265, 0.012, 0.006), [0, 0.147, -0.108], [-0.17, 0, 0]); b.box(k, [0, 0.148, -0.1005], [0.385, 0.25, 0.002], [-0.17, 0, 0], 1, false); }} />
      <mesh position={[0, 0.149, -0.098]} rotation={[-0.17, 0, 0]}><planeGeometry args={[0.365, 0.228]} /><meshBasicMaterial map={screenTex(f)} toneMapped={false} fog={false} /></mesh></group></>; };

/** swinging leaf of the B-Wing fire door.  it: at (hinge, floor), open [{t,v}] (rad, 0 = closed across the corridor, + = away from the runner) */
const FireLeaf: React.FC<ItemProps> = ({ it, t }) => { const a = keyed(it.open, t); return <><Contact p={[it.at[0] + 0.7 * Math.sin(a), it.at[1], it.at[2] + 0.7 * Math.cos(a)]} w={0.3 + 1.3 * Math.abs(Math.sin(a))} d={0.3 + 1.3 * Math.cos(a)} o={0.6} /><group position={it.at} rotation={[0, a, 0]}><Mesh id="fire_leaf" build={(b) => { const m = paintM("#C8503C"); b.geo(m, rbox(0.075, 2.22, 1.5, 0.015), [0, 1.125, 0.77]); for (const s of [-1, 1]) { b.geo(mat("#ffffff", { t: TT.pane(), gloss: 90 }), quad(0.4, 0.8), [s * 0.041, 1.55, 1.0], [0, (s * Math.PI) / 2, 0]); b.geo(chrome(), rbox(0.05, 0.08, 1.15, 0.025), [s * 0.075, 0.98, 0.8]); b.geo(steel(), rbox(0.012, 0.26, 1.36, 0.004), [s * 0.042, 0.18, 0.77]); } }} /></group></>; };

/** a locker that opens.  it: at (floor point under the middle of the door plane), open [{t,v}] (rad, hinge on the left), n (number) */
const LockerOpen: React.FC<ItemProps> = ({ it, t }) => { const [x, , z] = it.at as V3, a = -keyed(it.open, t);
  return <><group position={[x, 0, z]}><Mesh id="locker_in" build={(b) => { const d = mat(dark(LOCKER_G, 0.34)); b.box(d, [0, 1.1, 0.004], [0.42, 1.95, 0.004], [0, 0, 0], 1, false); b.box(mat(dark(LOCKER_G, 0.62)), [0, 1.62, 0.02], [0.4, 0.025, 0.03]); b.box(mat(dark(LOCKER_G, 0.62)), [0, 0.42, 0.02], [0.4, 0.025, 0.03]); ["#D9483A", "#2F79C2", "#F0B22F", "#8D62BE"].forEach((k, i) => b.box(mat(k), [-0.13 + i * 0.075, 1.75 + (i % 2) * 0.012, 0.016], [0.058, 0.22 + (i % 2) * 0.03, 0.02], [0, 0, i === 3 ? 0.12 : 0], 1, false)); b.box(mat("#FFF1B0"), [0.06, 1.24, 0.01], [0.13, 0.13, 0.004], [0, 0, 0.1], 1, false); b.geo(chrome(), new THREE.TorusGeometry(0.03, 0.006, 6, 14, Math.PI), [-0.08, 1.52, 0.02], [0, 0, Math.PI]);
      b.box(d, [0.105, 0.95, 0.027], [0.076, 0.1, 0.004], [0, 0, 0], 1, false); }} /></group>{/* back-panel patch hides the closed wall locker's padlock behind the open cavity */}
    <group position={[x - 0.213, 0, z + 0.034]} rotation={[0, a, 0]}><Mesh id={`locker_door${it.n ?? 237}`} build={(b) => { b.geo(mat("#ffffff", { t: TT.locker("#439F60", it.n ?? 237), bump: 2.2, gloss: 26 }), quad(0.426, 1.96), [0.213, 1.1, 0.012]); b.geo(mat(dark(LOCKER_G, 0.7)), quad(0.426, 1.96), [0.213, 1.1, -0.012], [0, Math.PI, 0]); b.box(mat(dark(LOCKER_G, 0.5)), [0.425, 1.1, 0], [0.006, 1.96, 0.024], [0, 0, 0], 1, false); b.geo(chrome(), rbox(0.022, 0.1, 0.02, 0.006), [0.326, 1.07, 0.026]); }} /></group></>; }; // 3D pull bar on the painted recess: hands close on it

/** Sam's demo.  it: at (tabletop point, middle of the ramp), run [{t,v}] (metres the glider has crept), put [{t,v}] (metres above the table while it is being set down) */
export { RAMP3 };
export const GliderRamp: React.FC<ItemProps> = ({ it, t }) => { const at = it.at as V3, up = keyed(it.put, t), s = 0.1 + keyed(it.run, t), u = s / RAMP3.len, a = -Math.atan((RAMP3.hi - RAMP3.lo) / RAMP3.len);
  // wob [t0, t1]: the hover gives out: it rolls side to side, then drops the last millimetres onto the magnets and stays dead
  const wb = it.wob as [number, number] | undefined, wq = wb ? smooth((t - wb[0]) / 0.12) * (1 - smooth((t - wb[1] + 0.22) / 0.22)) : 0, wT = wb ? t - wb[0] : 0, dead = wb ? smooth((t - wb[1] + 0.1) / 0.1) : 0;
  return <><Contact p={at} w={0.86} d={0.34} o={0.75 * Math.max(0.25, 1 - up * 4)} /><group position={[at[0], at[1] + up, at[2]]}><Mesh id="glider_ramp" build={(b) => { const q = new THREE.Shape(), L = RAMP3.len / 2; q.moveTo(-L, 0); q.lineTo(L, 0); q.lineTo(L, RAMP3.lo); q.lineTo(-L, RAMP3.hi); q.closePath(); b.geo(mat("#C79A62"), extrude(q, 0.2, 0.002, 1, 0.5), [0, 0.001, 0]); const top = mat("#DDB57C"); b.box(top, [0, (RAMP3.hi + RAMP3.lo) / 2 + 0.004, 0], [RAMP3.len + 0.02, 0.006, 0.215], [0, 0, a], 1, false); for (const z of [-0.075, 0.075]) for (let i = 0; i < 11; i++) { const v = (i + 0.5) / 11; b.geo(mat(i % 2 ? "#D9483A" : "#2F79C2", { gloss: 40 }), rbox(0.046, 0.014, 0.026, 0.004), [-L + v * RAMP3.len, rampTop(v) + 0.013, z], [0, 0, a]); }
        b.box(mat("#C9CED6", { gloss: 50 }), [L - 0.03, 0.03, 0.108], [0.07, 0.04, 0.003], [0, 0, 0], 1, false); b.box(mat("#C9CED6", { gloss: 50 }), [-L + 0.07, 0.06, 0.108], [0.09, 0.035, 0.003], [0, 0, 0.1], 1, false); }} />
      <group position={[-RAMP3.len / 2 + s, rampTop(u) + 0.034 + 0.0016 * Math.sin(t * 9) * (1 - dead) - 0.0065 * dead, 0]} rotation={wb ? [0.3 * wq * Math.sin(wT * 19), 0.1 * wq * Math.sin(wT * 13 + 1), a + 0.05 * wq * Math.sin(wT * 15) - 0.02 * dead] : [0, 0, a]}><Mesh id="glider" build={(b) => { const w = mat("#F3D9A4"), r = paintM("#4F8F5B"); b.geo(w, rbox(0.13, 0.016, 0.05, 0.006), [0, 0, 0]); b.box(r, [0.0, 0.012, 0], [0.05, 0.006, 0.19]); b.box(r, [-0.055, 0.028, 0], [0.026, 0.044, 0.005]); b.box(r, [-0.055, 0.018, 0], [0.024, 0.005, 0.08]); b.geo(mat("#D9483A"), new THREE.SphereGeometry(0.011, 10, 8), [0.066, 0.002, 0]); for (const z of [-0.075, 0.075]) b.geo(mat("#2F79C2", { gloss: 40 }), rbox(0.03, 0.009, 0.02, 0.003), [0, 0.004, z]); strut(b, mat("#5A3B2C"), [0.02, 0.006, -0.02], [0.02, 0.034, -0.02], 0.006, true); }} /></group></group></>; };

registerItem("school_chair", Chair); registerItem("laptop", Laptop); registerItem("fire_leaf", FireLeaf); registerItem("locker_open", LockerOpen); registerItem("glider_ramp", GliderRamp);

// ---------- sprite art ----------
const L = 6;
export const drawPen = (c: C2, len: number, lw: number) => { const w = len * 0.1; c.beginPath(); c.roundRect(-len / 2, -w / 2, len * 0.84, w, w * 0.42); fillInk(c, "#2F79C2", lw); c.fillStyle = "rgba(255,255,255,0.55)"; c.fillRect(-len * 0.44, -w * 0.3, len * 0.68, w * 0.2); c.beginPath(); c.moveTo(len * 0.34, -w / 2); c.lineTo(len * 0.47, -w * 0.12); c.lineTo(len * 0.47, w * 0.12); c.lineTo(len * 0.34, w / 2); c.closePath(); fillInk(c, "#F4EFE2", lw); c.beginPath(); c.moveTo(len * 0.47, 0); c.lineTo(len * 0.5, 0); ink(c, lw * 1.3); c.beginPath(); c.roundRect(-len / 2, -w * 0.5, len * 0.07, w, w * 0.3); fillInk(c, "#1F5590", lw); c.beginPath(); c.roundRect(-len * 0.46, -w * 0.82, len * 0.26, w * 0.26, w * 0.12); fillInk(c, "#1F5590", lw * 0.8); };
Object.assign(ART, {
  pen: { w: 420, h: 90, m: 0.055, draw: (c: C2) => { c.translate(210, 48); drawPen(c, 390, L); } },
  // Marcus's lifted shoe, sole to the camera. Colours = castPresets.marcus (neon #FF1F3D, white midsole, #FFD9DF accent)
  sole_lift: { w: 760, h: 1240, m: 1.35, draw: (c: C2) => { const RED = "#FF1F3D", DEEP = "#C9102C"; c.translate(380, 340);
    band(c, () => { c.beginPath(); c.moveTo(236, -360); c.quadraticCurveTo(214, 160, 96, 330); }, 86, "#A9714B", L * 1.3); band(c, () => { c.beginPath(); c.moveTo(118, 296); c.lineTo(78, 356); }, 104, "#FFFFFF", L * 1.3);
    const g = c.createRadialGradient(-40, 540, 40, -40, 540, 400); g.addColorStop(0, "rgba(255,90,110,0.55)"); g.addColorStop(1, "rgba(255,90,110,0)"); c.fillStyle = g; c.fillRect(-380, 140, 760, 760);
    c.save(); c.translate(-30, 560); c.rotate(0.24);
    const sole = (d: number) => { c.beginPath(); c.moveTo(-8, -286 - d); c.bezierCurveTo(108 + d, -290 - d, 142 + d, -160, 122 + d, -44); c.bezierCurveTo(108 + d, 34, 106 + d, 90, 112 + d, 170); c.bezierCurveTo(118 + d, 262 + d, 60, 300 + d, 0, 300 + d); c.bezierCurveTo(-66, 300 + d, -112 - d, 262 + d, -108 - d, 176); c.bezierCurveTo(-104 - d, 86, -126 - d, 34, -138 - d, -52); c.bezierCurveTo(-154 - d, -176, -112 - d, -284 - d, -8, -286 - d); c.closePath(); };
    c.save(); c.translate(24, 10); sole(26); fillInk(c, DEEP, L * 1.4); c.restore(); sole(17); fillInk(c, "#FFFFFF", L * 1.4); sole(0); fillInk(c, RED, L * 1.1);
    c.save(); sole(0); c.clip(); c.fillStyle = DEEP; for (let y = -262; y < 292; y += 38) { if (y > 6 && y < 78) continue; c.beginPath(); for (let i = 0; i <= 8; i++) { const x = -160 + i * 40, z = y + (i % 2 ? 14 : -4); if (i) c.lineTo(x, z); else c.moveTo(x, z); } ink(c, 11, DEEP); } c.beginPath(); c.arc(-6, -150, 58, 0, 7); fillInk(c, RED, 9); c.beginPath(); c.arc(-6, -150, 30, 0, 7); fillInk(c, "#FFD9DF", 7); c.beginPath(); c.roundRect(-86, 14, 170, 52, 16); fillInk(c, "#FFD9DF", 7); c.fillStyle = "rgba(255,255,255,0.4)"; c.beginPath(); c.ellipse(-74, -176, 20, 84, 0.16, 0, 7); c.fill(); c.restore(); sole(0); ink(c, L * 1.1); c.restore();
    for (const [x, y, a] of [[-300, 330, -2.5], [-330, 540, 3.1], [-250, 790, 2.4], [210, 700, 0.5], [262, 520, 0.05]] as [number, number, number][]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); ink(c, 20, INK); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 46, y + Math.sin(a) * 46); ink(c, 10, "#FFE066"); } } },
});
