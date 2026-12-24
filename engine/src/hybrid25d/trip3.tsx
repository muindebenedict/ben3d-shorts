// The way to the train (kit 3, fourth box of things): "train3" (coaches with one sliding door each, a real inside: somebody can stand in the door), "present3"
// (a big flat present; Haul3), "panel3" (what was in it: a wooden door panel full of shoe marks), "unwrap3" (the present torn open), "lace3" (macro: a foot comes down on the loose lace of the other shoe). Motion is a pure function of t.
import React from "react";
import * as THREE from "three";
import { registerItem, ItemProps } from "./registry";
import { SetBatch } from "./sets/kit3d";
import { SetMeshes } from "./sets/SetMeshes";
import * as K from "./sets/v3/blocks";
import { Haul3, Moved, keyed3 } from "./haul3";
import { buildPanel, cloth, DOOR3 } from "./home3";
import { shoe3 } from "./ride3";
import { pathAt } from "./performance";
import { smooth, lerp } from "./motion";
type V3 = [number, number, number]; type B = SetBatch; type KV = { t: number; v: number }[]; type C2 = CanvasRenderingContext2D;
const { mat, paintM, chrome, rbox, strut, tube, quad, light, dark, contact } = K, PI = Math.PI, Y0: V3 = [0, 0, 0], ONE: V3 = [1, 1, 1];
const cyl = (a: number, c: number, h: number, n = 24) => new THREE.CylinderGeometry(a, c, h, n);

// ---------- the train. Local: platform level y = 0, front skin z = 0, body goes back to z = -2.4, the door of every coach is at x = 0 ----------
export const TRAIN3 = { L: 8.4, gap: 0.42, door: 1.28, doorH: 2.08, depth: 2.4, top: 2.5, stand: [0, 0, -0.42] as V3 };
const WIN = [1.42, 2.5, 3.52], WW = 0.86, WY = 1.36, WH = 0.78;
const buildCoach = (col: string, end: 0 | 1 | -1) => () => { const b = new SetBatch(), { L, door: dw, doorH: dh, depth: D, top } = TRAIN3, h = L / 2, red = paintM(col, { gloss: 70, reflect: 0.06 }), cream = paintM("#FFF3DC", { gloss: 60 }), dk = mat("#2A3048"), steel = mat("#8C96AC", { gloss: 60 }), rub = mat("#23273A");
  // under the floor
  b.box(dk, [0, -0.3, -D / 2], [L - 0.1, 0.4, D - 0.3]); for (const s of [-1, 1]) for (const q of [-0.55, 0.55]) { b.geo(steel, cyl(0.34, 0.34, 0.12, 30).rotateX(PI / 2), [s * 2.7 + q, -0.62, -0.42]); b.geo(dk, cyl(0.13, 0.13, 0.15, 20).rotateX(PI / 2), [s * 2.7 + q, -0.62, -0.42]); }
  // front skin around the door and the windows
  for (const s of [-1, 1]) { const x0 = dw / 2, w = h - x0, cx = s * (x0 + w / 2); b.geo(red, rbox(w, 0.98, 0.09, 0.03, 4), [cx, 0.43, -0.045]); b.box(mat("#F7D58A"), [cx, 0.86, 0.004], [w - 0.02, 0.045, 0.012]); b.box(mat(dark(col, 0.72)), [cx, -0.03, 0.002], [w, 0.09, 0.012]);
    b.geo(cream, rbox(w, 0.5, 0.09, 0.03, 4), [cx, WY + WH / 2 + 0.23, -0.045]); let a = x0; for (const [i, wx] of WIN.entries()) { const e = wx - WW / 2; b.box(cream, [s * (a + e) / 2, WY - 0.03, -0.045], [e - a, WH + 0.12, 0.088]); a = wx + WW / 2; void i;
      b.geo(rub, rbox(WW + 0.07, 0.05, 0.05, 0.015), [s * wx, WY - WH / 2 - 0.02, -0.01]); b.geo(rub, rbox(WW + 0.07, 0.05, 0.05, 0.015), [s * wx, WY + WH / 2 + 0.0, -0.01]); for (const q of [-1, 1]) b.geo(rub, rbox(0.045, WH + 0.04, 0.05, 0.015), [s * wx + q * (WW / 2 + 0.01), WY, -0.01]);
      b.geo(mat("#BFE4F4", { clear: true, opacity: 0.2, gloss: 100 }), quad(WW, WH), [s * wx, WY, -0.03], Y0, ONE, false); for (const [q, o] of [[-0.14, 0.4], [0.06, 0.25]]) { const g = quad(0.12, WH * 0.98), P = g.attributes.position as THREE.BufferAttribute; for (let k = 0; k < 4; k++) P.setX(k, P.getX(k) + (P.getY(k) > 0 ? 0.12 : -0.12)); b.geo(mat("#FFFFFF", { clear: true, opacity: o }), g, [s * wx + q, WY, -0.026], Y0, ONE, false); } }
    b.box(cream, [s * (a + h) / 2, WY - 0.03, -0.045], [h - a, WH + 0.12, 0.088]);
    // door frame, open button, grab rail
    b.geo(rub, rbox(0.055, dh + 0.06, 0.07, 0.015), [s * (dw / 2 + 0.01), dh / 2, 0.0]); b.geo(mat("#4FC46A", { emissive: "#1E6A34" }), cyl(0.04, 0.04, 0.03, 20).rotateX(PI / 2), [s * (dw / 2 + 0.13), 1.02, 0.012]); b.geo(chrome(), tube([[s * (dw / 2 - 0.08), 0.75, -0.22], [s * (dw / 2 - 0.08), 1.6, -0.22]], 0.018, 8, 10), Y0); }
  b.geo(cream, rbox(dw + 0.04, top - dh - 0.04, 0.09, 0.02), [0, (top + dh) / 2 + 0.01, -0.045]); b.geo(rub, rbox(dw + 0.12, 0.05, 0.07, 0.015), [0, dh + 0.02, 0]); b.geo(steel, rbox(dw + 0.1, 0.03, 0.2, 0.01), [0, -0.012, 0.03]);
  // the inside: floor, ceiling with lights, back wall with windows, pairs of seats
  b.box(mat("#5A6A86"), [0, -0.03, -D / 2], [L - 0.1, 0.05, D - 0.1]); b.box(mat("#FBF6EA"), [0, top - 0.06, -D / 2], [L - 0.1, 0.05, D - 0.1]); b.geo(mat("#FFFBEA", { emissive: "#EFE3B8" }), rbox(L - 1, 0.04, 0.24, 0.02), [0, top - 0.11, -0.95]); b.box(mat("#F3E6CB"), [0, 0.4, -D + 0.07], [L - 0.1, 0.9, 0.06]); b.box(mat("#F3E6CB"), [0, 2.12, -D + 0.07], [L - 0.1, 0.66, 0.06]);
  for (let i = 0; i < 8; i++) { const x = -h + 0.5 + i * ((L - 1) / 7); if (i < 7) b.geo(mat("#BFE3F6", { emissive: "#5E7E96" }), quad(0.98, 0.9), [x + 0.53, 1.36, -D + 0.05], Y0, ONE, false); b.box(mat("#F3E6CB"), [x, 1.36, -D + 0.07], [0.14, 1.0, 0.06]); }
  for (const s of [-1, 1]) for (const wx of WIN) for (const q of [-1, 1]) { const X = s * wx + q * 0.4; b.geo(mat("#2F8F8A"), rbox(0.15, 0.7, 0.86, 0.06, 5), [X, 0.88, -0.62]); b.geo(mat("#2F8F8A"), rbox(0.4, 0.14, 0.86, 0.05, 5), [X - q * 0.2, 0.46, -0.62]); b.geo(mat("#FFF3DC"), rbox(0.155, 0.16, 0.5, 0.05, 4), [X, 1.18, -0.62]); }
  for (const s of [-1, 1]) { b.box(mat("#E9D9B8"), [s * (dw / 2 + 0.24), 1.15, -1.3], [0.05, 2.3, 1.5]); b.box(end === s ? red : mat("#39415E"), [s * (h - 0.03), 1.12, -D / 2], [0.06, 2.7, D - 0.05]); }
  // roof: a low barrel with ribs, a gutter
  { const g = new THREE.CylinderGeometry(1, 1, L, 36, 1, false, -PI / 2, PI); g.rotateZ(PI / 2); g.scale(1, 0.42, D / 2 + 0.03); b.geo(mat("#A9B6C8", { gloss: 40 }), g, [0, top, -D / 2]); for (let i = 0; i < 9; i++) { const r = new THREE.TorusGeometry(1, 0.02, 6, 30, PI); r.rotateY(PI / 2); r.scale(1, 0.425, D / 2 + 0.035); b.geo(mat("#8E9CB2"), r, [-h + 0.5 + i * ((L - 1) / 8), top, -D / 2]); } b.geo(mat("#6E7C96"), rbox(L, 0.05, 0.08, 0.02), [0, top - 0.005, 0.0]); }
  for (const s of [-1, 1]) if (end !== s) b.geo(rub, rbox(0.42, 2.0, D - 0.7, 0.04), [s * (h + 0.21), 1.1, -D / 2]);
  // a face: two lamps and a big front window on the leading end
  if (end) { const X = end * (h + 0.02); b.geo(mat("#BFE4F4", { gloss: 100 }), rbox(0.05, 0.9, 1.7, 0.04, 4), [X, 1.55, -D / 2]); for (const z of [-0.45, -D + 0.45]) { b.geo(mat("#FFF6D0", { emissive: "#E8D890" }), cyl(0.13, 0.13, 0.08, 24).rotateZ(PI / 2), [X, 0.5, z]); K.halo(b, [X + end * 0.1, 0.5, z], 0.9, "#FFF0B0", 0.6); } }
  return b; };
const buildLeaf = (col: string, s: 1 | -1) => () => { const b = new SetBatch(), w = TRAIN3.door / 2, h = TRAIN3.doorH, red = paintM(light(col, 0.1), { gloss: 70 }); b.geo(red, rbox(w, 0.95, 0.05, 0.02), [0, 0.475, 0]); b.geo(red, rbox(w, 0.24, 0.05, 0.02), [0, h - 0.12, 0]); for (const q of [-1, 1]) b.geo(red, rbox(0.1, h - 1.1, 0.05, 0.01), [q * (w / 2 - 0.05), (0.92 + h - 0.22) / 2, 0]); b.geo(mat("#BFE4F4", { clear: true, opacity: 0.35, gloss: 100 }), quad(w - 0.18, h - 1.16), [0, (0.93 + h - 0.22) / 2, 0.0], Y0, ONE, false); b.geo(mat("#23273A"), rbox(0.03, h, 0.06, 0.01), [-s * (w / 2 - 0.01), h / 2, 0.002]); b.geo(chrome(), tube([[-s * 0.12, 0.82, 0.05], [-s * 0.12, 1.02, 0.05]], 0.014, 6, 8), Y0); return b; };
/** it: at | path (x of the door of coach 0, platform height, front skin), coaches (3), first (index of the leftmost coach, default -1: one on each side), open (0..1), col, lead (1 = the face is on the right) */
const Train: React.FC<ItemProps> = ({ it, t }) => { const p = it.path ? (pathAt(it.path as never, t) as V3) : (it.at as V3), n: number = it.coaches ?? 3, f: number = it.first ?? -1, col: string = it.col ?? "#D9483A", op = keyed3(it.open as KV, t, 0), P = TRAIN3.L + TRAIN3.gap, q = TRAIN3.door / 2, lead: number = it.lead ?? 0;
  return <group position={p as V3}>{Array.from({ length: n }, (_, i) => { const k = f + i, e = (lead > 0 && i === n - 1 ? 1 : lead < 0 && i === 0 ? -1 : 0) as 0 | 1 | -1, o = k === 0 ? op : 0; return <group key={i} position={[k * P, 0, 0]}><SetMeshes make={buildCoach(col, e)} mode="decal" id={`item:train3:${col}:${e}`} />{([-1, 1] as const).map((s) => <group key={s} position={[s * (q / 2 + o * (q - 0.03)), 0.01, 0.055]}><SetMeshes make={buildLeaf(col, s)} mode="decal" id={`item:train3:leaf:${col}:${s}`} /></group>)}</group>; })}</group>; };
registerItem("train3", Train);

// ---------- the present: as big as the bottom of a door, and as flat ----------
export const PRESENT3 = { w: 0.8, h: 0.7, d: 0.075 };
export const wrapPic = (c: C2, W: number, H: number) => { c.fillStyle = "#3FB0A6"; c.fillRect(0, 0, W, H); for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) { const x = (i + 0.5 + (j % 2 ? 0.5 : 0)) * (W / 8), y = (j + 0.5) * (H / 7); c.fillStyle = (i + j) % 3 ? "#EAFBF6" : "#F7D58A"; c.beginPath(); c.arc(x, y, W * 0.017, 0, 7); c.fill(); } c.strokeStyle = "rgba(20,90,84,0.45)"; c.lineWidth = 2.5; for (const [a, d, e, f] of [[0.86, 0.02, 0.85, 0.98], [0.86, 0.16, 0.99, 0.02], [0.02, 0.97, 0.12, 0.86], [0.4, 0.02, 0.47, 0.1]]) { c.beginPath(); c.moveTo(a * W, d * H); c.lineTo(e * W, f * H); c.stroke(); } c.fillStyle = "rgba(255,255,255,0.1)"; c.beginPath(); c.moveTo(W * 0.05, 0); c.lineTo(W * 0.3, 0); c.lineTo(W * 0.1, H); c.lineTo(-W * 0.12, H); c.fill(); };
const buildPresent = () => { const b = new SetBatch(), { w, h, d } = PRESENT3, pap = K.pic("trip3|wrap", 512, 448, wrapPic, { gloss: 30 }), rib = mat("#E8604C", { gloss: 40 }), rd = mat("#B9402F"), x = -0.13, y = h * 0.6; b.geo(mat("#3AA198"), rbox(w, h, d, 0.018, 3), [0, h / 2, 0]); b.geo(pap, quad(w - 0.03, h - 0.03), [0, h / 2, d / 2 + 0.002], Y0, ONE, false);
  b.geo(rib, rbox(0.055, h + 0.008, d + 0.012, 0.004), [x, h / 2, 0], [0, 0, 0.012]); b.geo(rib, rbox(w + 0.008, 0.055, d + 0.012, 0.004), [0, y, 0], [0, 0, -0.014]);
  const z = d / 2 + 0.012; for (const s of [-1, 1]) { b.geo(rib, tube([[x, y, z], [x + s * 0.06, y + 0.075, z + 0.045], [x + s * 0.135, y + 0.055, z + 0.03], [x + s * 0.11, y - 0.005, z + 0.012], [x, y, z]], 0.017, 30, 8), Y0, [0, 0, 0]); b.geo(rd, rbox(0.055, 0.03, 0.012, 0.006), [x + s * 0.07, y + 0.026, z + 0.016], [0, 0, s * 0.4]); b.geo(rib, rbox(0.04, 0.16, 0.008, 0.003), [x + s * 0.05, y - 0.085, z + 0.006], [0.05, 0, s * 0.5]); } b.geo(rib, new THREE.SphereGeometry(0.032, 16, 12), [x, y, z + 0.016], Y0, [1, 0.85, 0.7]);
  b.geo(mat("#FFF8DC", { clear: true, opacity: 0.75 }), quad(0.12, 0.045), [w * 0.34, 0.16, d / 2 + 0.005], [0, 0, 0.28], ONE, false); return b; };
/** it: Haul3 (at | path = middle of the bottom edge) + lean (rad, top goes back), flat (lies on its back) */
const Present: React.FC<ItemProps> = ({ it, t }) => { const o = it as Haul3; return <Moved o={o} t={t} w={PRESENT3.w} d={it.flat ? PRESENT3.h : 0.16}><group rotation={[it.flat ? -PI / 2 : -(it.lean ?? 0), 0, 0]} position={it.flat ? [0, PRESENT3.d / 2, PRESENT3.h / 2] : Y0}><SetMeshes make={buildPresent} mode="decal" id="item:present3" /></group></Moved>; };
registerItem("present3", Present);

// ---------- what was in it: the bottom panel of a bedroom door ----------
const N_STRIP = 7;
/** jagged strips of wrapping paper, left to right: outline in metres (origin = bottom middle of the present) */
const strips = Array.from({ length: N_STRIP }, (_, i) => { const { w, h } = PRESENT3, x = (k: number) => -w / 2 + (k / N_STRIP) * w, edge = (k: number): [number, number][] => Array.from({ length: 9 }, (_, j) => [x(k) + (k === 0 || k === N_STRIP ? 0 : Math.sin(k * 7.3 + j * 2.4) * 0.022 + (j % 2 ? 0.012 : -0.01)), (j / 8) * h]); return [...edge(i), ...edge(i + 1).reverse()]; });
const stripGeo = (i: number) => { const { w, h } = PRESENT3, s = new THREE.Shape(); strips[i].forEach(([x, y], k) => (k ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); const g = new THREE.ShapeGeometry(s), P = g.attributes.position as THREE.BufferAttribute, U = g.attributes.uv as THREE.BufferAttribute; for (let k = 0; k < P.count; k++) U.setXY(k, P.getX(k) / w + 0.5, P.getY(k) / h); return g; };
let sg: THREE.BufferGeometry[] | null = null, paperM: THREE.Material | null = null, backM: THREE.Material | null = null;
const buildPanel3 = (rest: boolean) => () => { const b = buildPanel(11)(), { panelW: pw, panelH: ph } = DOOR3, saw = mat("#E9C48E"); for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.geo(saw, rbox(0.035 + 0.03 * ((i * 37) % 5) / 5, 0.006, 0.02, 0.002), [(-pw / 2 + 0.05) + i * (pw - 0.1) / 6, (s * ph) / 2, 0], [0, 0, 0.1 * (((i * 13) % 3) - 1)]);
  if (rest) { const pap = mat("#3FB0A6"), wh = mat("#EAFBF6"); for (const [x, y, r, q] of [[-pw / 2 + 0.06, -ph / 2 + 0.05, 0.4, 0.17], [pw / 2 - 0.05, -ph / 2 + 0.04, -0.5, 0.13]] as const) { b.geo(pap, rbox(q, 0.1, 0.006, 0.002), [x, y, 0.024], [0, 0, r]); b.geo(wh, rbox(q * 0.9, 0.018, 0.008, 0.002), [x, y + 0.05, 0.026], [0.3, 0, r + 0.12]); } } return b; };
/** it: Haul3 (at | path = middle of the bottom edge) + lean, rest (two scraps of paper still stick to it) */
const Panel: React.FC<ItemProps> = ({ it, t }) => { const o = it as Haul3; return <Moved o={o} t={t} w={DOOR3.panelW} d={0.14}><group rotation={[-(it.lean ?? 0), 0, (it.roll as number) ?? 0]}><group position={[0, DOOR3.panelH / 2, 0]}><SetMeshes make={buildPanel3(!!it.rest)} mode="decal" id={`item:panel3:${it.rest ? 1 : 0}`} /></group></group></Moved>; };
registerItem("panel3", Panel);
/** the present being torn open: tear = keys 0..1, the strips come off from left to right, swing out and fall */
const Unwrap: React.FC<ItemProps> = ({ it, t }) => { const o = it as Haul3, u = keyed3(it.tear as never, t, 0); if (!sg) { sg = strips.map((_, i) => stripGeo(i)); paperM = (K.pic("trip3|wrap", 512, 448, wrapPic, { gloss: 30 }) as THREE.MeshLambertMaterial).clone(); paperM.side = THREE.FrontSide; backM = mat("#F4FBF8", { side: THREE.BackSide }); } const G = sg;
  return <Moved o={o} t={t} w={PRESENT3.w} d={0.16}><group rotation={[-(it.lean ?? 0), 0, 0]}><group position={[0, PRESENT3.h / 2, 0]}><SetMeshes make={buildPanel3(true)} mode="decal" id="item:panel3:1" /></group>
    {G.map((g, i) => { const s = Math.min(1, Math.max(0, (u - i * 0.115) / 0.31)); if (s >= 1) return null; const e = s * s, sd = i % 2 ? 1 : -1, x0 = -PRESENT3.w / 2 + ((i + 0.5) / N_STRIP) * PRESENT3.w; return <group key={i} position={[x0 + e * (0.16 * sd - 0.05), PRESENT3.h - e * 1.25 + 0.16 * Math.sin(Math.min(1, s * 2) * Math.PI) * 0.4, 0.03 + 0.3 * Math.sqrt(s)]} rotation={[-1.9 * s, 0.7 * sd * s, 0.9 * sd * e]}><group position={[-x0, -PRESENT3.h, 0]}><mesh geometry={g} material={paperM!} /><mesh geometry={g} material={backM!} /></group></group>; })}</group></Moved>; };
registerItem("unwrap3", Unwrap);

// ---------- the lace: two legs in jeans. The right shoe stands, its lace lies on the ground; the left foot comes down on it at t0, then the right one wants to go on ----------
const denim = () => mat("#ffffff", { t: cloth("#2F4E86", "#46679F", "dots"), bump: 0.5 });
const buildLeg = (loose: boolean) => () => { const b = new SetBatch(), m = denim(); shoe3(b, 0, 0, 1.1, 0, loose); b.geo(m, tube([[-0.085, 0.15, 0], [-0.08, 0.3, 0], [-0.06, 0.55, 0], [-0.01, 0.95, 0]], 0.082, 30, 22), Y0); b.geo(mat("#6E8CC0"), new THREE.TorusGeometry(0.083, 0.02, 10, 30), [-0.086, 0.165, 0], [PI / 2, 0.02, 0]); b.geo(mat("#FFFFFF"), cyl(0.05, 0.05, 0.08, 20), [-0.085, 0.125, 0]); return b; };
const buildLace = (taut: boolean) => () => { const b = new SetBatch(), m = mat("#FFF8EA"), P: V3[] = taut ? [[0.05, 0.118, 0.01], [0.13, 0.07, 0.05], [0.24, 0.02, 0.1], [0.34, 0.008, 0.13]] : [[0.05, 0.118, 0.01], [0.1, 0.1, 0.06], [0.13, 0.02, 0.09], [0.2, 0.008, 0.06], [0.27, 0.008, 0.12], [0.36, 0.008, 0.1], [0.44, 0.008, 0.15]]; b.geo(m, tube(P, 0.0062, 60, 8), Y0); const e = P[P.length - 1]; if (!taut) b.geo(mat("#E8604C"), cyl(0.0065, 0.0065, 0.03, 10).rotateZ(PI / 2), [e[0] + 0.012, e[1], e[2]]); return b; };
/** it: at, t0 (the left foot lands), s */
const Lace: React.FC<ItemProps> = ({ it, t }) => { const t0: number = it.t0 ?? 0.6, a = smooth((t - t0 + 0.42) / 0.42), pull = smooth((t - t0 - 0.1) / 0.16) * (1 - 0.35 * smooth((t - t0 - 0.34) / 0.12)), jerk = t > t0 + 0.26 ? 0.012 * Math.sin((t - t0) * 60) * Math.exp(-(t - t0 - 0.26) * 9) : 0, lift = Math.sin(Math.min(1, a) * PI) * 0.16;
  return <group position={it.at as V3} scale={it.s ?? 1}><group position={[0.05 * pull + jerk, 0.004, -0.06]} rotation={[0, 0, -0.34 * pull]}><SetMeshes make={buildLeg(true)} mode="decal" id="item:lace3:right" /></group>{t < t0 + 0.08 ? <group position={[0, 0, -0.06]}><SetMeshes make={buildLace(false)} mode="decal" id="item:lace3:slack" /></group> : <group position={[0.05 * pull, 0, -0.06]}><SetMeshes make={buildLace(true)} mode="decal" id="item:lace3:taut" /></group>}
    <group position={[lerp(-0.62, 0.36, a), 0.004 + lift, 0.09]} rotation={[0, 0, 0.42 * (1 - a) * Math.sin(Math.min(1, a * 1.2 + 0.1) * PI) - 0.02]}><SetMeshes make={buildLeg(false)} mode="decal" id="item:lace3:left" /></group></group>; };
registerItem("lace3", Lace);
/** every builder of this file, for the smoke test */
export const TRIP_PARTS3: Record<string, () => SetBatch> = { panel3: buildPanel3(false), panel3_rest: buildPanel3(true), train_mid: buildCoach("#D9483A", 0), train_lead: buildCoach("#D9483A", 1), train_leaf: buildLeaf("#D9483A", 1), present: buildPresent, leg_loose: buildLeg(true), leg: buildLeg(false), lace_slack: buildLace(false), lace_taut: buildLace(true) };
void contact; void strut;
