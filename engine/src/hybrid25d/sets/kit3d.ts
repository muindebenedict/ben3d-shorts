// Hybrid25D v1 set kit: un-outlined low-poly world. Textures are painted ONCE into cached canvases; static geometry is
// collected in a SetBatch and merged per material group (+ caster flag) so a whole set is a handful of draw calls.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { WORLD } from "../palette";

export type V3 = [number, number, number];
export const rnd = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };

// ---------- cached painted textures ----------
const TEX = new Map<string, THREE.CanvasTexture>();
export function paint(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, repeat = true) {
  const hit = TEX.get(key); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  TEX.set(key, t); return t;
}
const speckle = (c: CanvasRenderingContext2D, W: number, H: number, n: number, seed: number, dark: string, light: string, s = 2) => { const r = rnd(seed); for (let i = 0; i < n; i++) { c.fillStyle = r() > 0.5 ? dark : light; c.fillRect(r() * W, r() * H, s, s); } };
export const T = {
  stucco: (base: string) => paint(`stucco|${base}`, 512, 512, (c, W, H) => {
    c.fillStyle = base; c.fillRect(0, 0, W, H);
    const r = rnd(3); for (let i = 0; i < 40; i++) { const g = c.createRadialGradient(r() * W, r() * H, 0, r() * W, r() * H, 40 + r() * 90); g.addColorStop(0, `rgba(${r() > 0.5 ? "255,250,235" : "120,90,60"},0.07)`); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    speckle(c, W, H, 2600, 7, "rgba(90,70,50,0.09)", "rgba(255,255,240,0.09)");
    c.strokeStyle = "rgba(110,85,60,0.22)"; c.lineWidth = 1.4; for (let k = 0; k < 3; k++) { let x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 6; i++) { x += (r() - 0.5) * 30; y += 8 + r() * 14; c.lineTo(x, y); } c.stroke(); }
  }),
  cobble: () => paint("cobble", 512, 512, (c, W, H) => {
    c.fillStyle = WORLD.cobbleDark; c.fillRect(0, 0, W, H); const r = rnd(11), n = 8, s = W / n;
    for (let y = 0; y < n * 1.4; y++) for (let x = 0; x < n + 1; x++) { const ox = (y % 2) * s * 0.5, cx = x * s + ox + (r() - 0.5) * 6, cy = y * s * 0.72 + (r() - 0.5) * 5, v = 0.86 + r() * 0.24;
      c.fillStyle = shade(WORLD.cobble, v); c.beginPath(); c.roundRect(cx - s * 0.44, cy - s * 0.3, s * 0.88, s * 0.6, s * 0.2); c.fill();
      c.fillStyle = "rgba(255,250,235,0.16)"; c.beginPath(); c.roundRect(cx - s * 0.38, cy - s * 0.27, s * 0.6, s * 0.18, s * 0.1); c.fill(); }
  }),
  roof: () => paint("roof", 256, 256, (c, W, H) => { c.fillStyle = shade(WORLD.roof, 0.85); c.fillRect(0, 0, W, H); for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { const ox = (y % 2) * 16; c.fillStyle = shade(WORLD.roof, 0.95 + ((x * 7 + y * 3) % 5) * 0.04); c.beginPath(); c.ellipse(x * 32 + ox, y * 32 + 22, 15, 18, 0, 0, Math.PI); c.fill(); } }),
  shutter: (col: string) => paint(`shutter|${col}`, 128, 256, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.fillStyle = shade(col, 0.75); c.fillRect(0, 0, W, 10); c.fillRect(0, H - 10, W, 10); c.fillRect(0, 0, 10, H); c.fillRect(W - 10, 0, 10, H);
    for (let y = 18; y < H - 14; y += 14) { c.fillStyle = shade(col, 0.72); c.fillRect(12, y + 8, W - 24, 5); c.fillStyle = shade(col, 1.12); c.fillRect(12, y, W - 24, 3); } }, false),
  stripes: (a: string, b: string) => paint(`stripes|${a}|${b}`, 256, 64, (c, W, H) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(i * 32, 0, 32, H); } c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(0, H - 10, W, 10); }),
  wood: (base: string) => paint(`wood|${base}`, 256, 256, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H); const r = rnd(5);
    for (let y = 0; y < H; y += 64) { c.fillStyle = shade(base, 0.92 + r() * 0.16); c.fillRect(0, y, W, 62); c.fillStyle = shade(base, 0.7); c.fillRect(0, y + 62, W, 2); }
    c.strokeStyle = shade(base, 0.82); c.lineWidth = 1.2; for (let i = 0; i < 40; i++) { const y = r() * H; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * 0.3, y + (r() - 0.5) * 8, W * 0.6, y + (r() - 0.5) * 8, W, y); c.stroke(); } }),
  concrete: () => paint("concrete", 512, 512, (c, W, H) => { c.fillStyle = WORLD.concrete; c.fillRect(0, 0, W, H); speckle(c, W, H, 5000, 21, "rgba(80,75,70,0.08)", "rgba(255,255,250,0.07)");
    const r = rnd(4); for (let i = 0; i < 9; i++) { const g = c.createRadialGradient(r() * W, r() * H, 0, r() * W, r() * H, 30 + r() * 70); g.addColorStop(0, "rgba(70,60,50,0.1)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    c.fillStyle = "rgba(90,84,78,0.35)"; c.fillRect(0, H / 2, W, 2); c.fillRect(W / 2, 0, 2, H); }),
  grass: () => paint("grass", 256, 256, (c, W, H) => { c.fillStyle = "#86A85E"; c.fillRect(0, 0, W, H); speckle(c, W, H, 3000, 8, "rgba(60,90,40,0.25)", "rgba(190,220,140,0.2)", 3); }),
  glass: () => paint("glass", 128, 256, (c, W, H) => { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#5D7A92"); g.addColorStop(1, "#2E4256"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(255,255,255,0.18)"; c.beginPath(); c.moveTo(W * 0.2, 0); c.lineTo(W * 0.45, 0); c.lineTo(0, H * 0.5); c.lineTo(0, H * 0.25); c.fill(); }, false),
  siding: (base: string) => paint(`siding|${base}`, 256, 256, (c, W, H) => { c.fillStyle = base; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 32) { c.fillStyle = shade(base, 0.86); c.fillRect(0, y + 28, W, 4); } }),
  net: () => paint("net", 128, 128, (c, W, H) => { c.clearRect(0, 0, W, H); c.strokeStyle = "rgba(250,250,250,0.95)"; c.lineWidth = 5; for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32 + 64, H); c.stroke(); c.beginPath(); c.moveTo(i * 32 + 64, 0); c.lineTo(i * 32, H); c.stroke(); } }),
  cloth: (col: string) => paint(`cloth|${col}`, 64, 64, (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(0, H * 0.7, W, H * 0.3); c.fillStyle = "rgba(255,255,255,0.15)"; c.fillRect(W * 0.1, 0, W * 0.12, H); }, false),
  pegboard: () => paint("pegboard", 512, 384, (c, W, H) => { c.fillStyle = "#B88A5C"; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(70,45,25,0.55)"; for (let y = 12; y < H; y += 22) for (let x = 12; x < W; x += 22) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); }
    const tool = (x: number, y: number, len: number, kind: number) => { c.fillStyle = kind ? "#8F98A2" : "#A7AFB8"; c.fillRect(x - 6, y, 12, len); if (kind === 0) { c.beginPath(); c.arc(x, y, 16, 0, 7); c.fill(); c.fillStyle = "#B88A5C"; c.fillRect(x - 6, y - 18, 12, 14); } else { c.fillStyle = "#C2442E"; c.fillRect(x - 9, y + len - 50, 18, 50); } };
    [[60, 40, 150, 0], [110, 40, 170, 0], [160, 40, 190, 0], [210, 40, 140, 0], [300, 40, 120, 1], [345, 40, 130, 1], [390, 40, 110, 1], [450, 50, 160, 0]].forEach(([x, y, l, k]) => tool(x, y, l, k));
    c.fillStyle = "#3D3F44"; c.fillRect(80, 260, 150, 28); c.fillRect(300, 250, 34, 90); c.fillStyle = "#E0A23A"; c.fillRect(360, 270, 110, 60); }, false),
  fence: () => paint("fence", 128, 128, (c, W, H) => { c.fillStyle = "#EFE6D4"; c.fillRect(0, 0, W, H); c.fillStyle = "rgba(120,100,80,0.15)"; c.fillRect(0, 0, 6, H); }),
  grille: () => paint("grille", 256, 128, (c, W, H) => { c.fillStyle = "#3A3B3E"; c.fillRect(0, 0, W, H); c.fillStyle = WORLD.chrome; c.fillRect(0, 0, W, 10); c.fillRect(0, H - 10, W, 10); for (let x = 10; x < W; x += 22) c.fillRect(x, 10, 7, H - 20); }, false),
};

// ---------- materials (Lambert: cheap, matte, no ink) ----------
const MATS = new Map<string, THREE.Material>();
export const lam = (color: string, opts: { map?: THREE.Texture; flat?: boolean; emissive?: string; side?: THREE.Side; alphaTest?: number; transparent?: boolean } = {}) => {
  const key = [color, opts.map?.uuid, opts.flat, opts.emissive, opts.side, opts.alphaTest, opts.transparent].join("|"); let m = MATS.get(key);
  if (!m) { m = new THREE.MeshLambertMaterial({ color, map: opts.map ?? null, flatShading: !!opts.flat, emissive: opts.emissive ?? "#000000", side: opts.side ?? THREE.FrontSide, alphaTest: opts.alphaTest ?? 0, transparent: !!opts.transparent }); MATS.set(key, m); }
  return m;
};

// box with world-unit UVs (textures tile at `tile` metres, consistent across boxes)
export function boxGeo(w: number, h: number, d: number, tile = 1) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv as THREE.BufferAttribute, dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] / tile, uv.getY(j) * dims[f][1] / tile); }
  return g;
}
const M4 = (p: V3, rot: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(...s));

export type Decal = { x: number; z: number; w: number; d: number; rot: number; o: number; round: boolean };
export class SetBatch {
  parts = new Map<THREE.Material, { cast: THREE.BufferGeometry[]; still: THREE.BufferGeometry[] }>();
  decals: Decal[] = [];
  add(mat: THREE.Material, g: THREE.BufferGeometry, m: THREE.Matrix4, cast = true) {
    const gg = (g.index ? g.toNonIndexed() : g.clone()); gg.applyMatrix4(m);
    for (const k of Object.keys(gg.attributes)) if (!["position", "normal", "uv"].includes(k)) gg.deleteAttribute(k);
    if (!gg.attributes.uv) gg.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((gg.attributes.position.count) * 2), 2));
    let e = this.parts.get(mat); if (!e) { e = { cast: [], still: [] }; this.parts.set(mat, e); } (cast ? e.cast : e.still).push(gg);
  }
  box(mat: THREE.Material, p: V3, s: V3, rot: V3 = [0, 0, 0], tile = 1, cast = true) { this.add(mat, boxGeo(s[0], s[1], s[2], tile), M4(p, rot), cast); }
  geo(mat: THREE.Material, g: THREE.BufferGeometry, p: V3, rot: V3 = [0, 0, 0], s: V3 = [1, 1, 1], cast = true) { this.add(mat, g, M4(p, rot, s), cast); }
  decal(x: number, z: number, w: number, d: number, rot = 0, o = 0.5, round = true) { this.decals.push({ x, z, w, d, rot, o, round }); }
  build() {
    const out: { geo: THREE.BufferGeometry; mat: THREE.Material; cast: boolean }[] = [];
    this.parts.forEach((e, mat) => { if (e.cast.length) out.push({ geo: mergeGeometries(e.cast)!, mat, cast: true }); if (e.still.length) out.push({ geo: mergeGeometries(e.still)!, mat, cast: false }); });
    return out;
  }
  // all ground decals as ONE mesh (round + rect drawn from one 2-cell atlas)
  decalGeo(y = 0.012) {
    if (!this.decals.length) return null;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    this.decals.forEach((d, i) => { const c = Math.cos(d.rot), s = Math.sin(d.rot), hw = d.w / 2, hd = d.d / 2, u0 = d.round ? 0 : 0.5;
      const pts: [number, number, number, number][] = [[-hw, -hd, u0, 0], [hw, -hd, u0 + 0.5, 0], [-hw, hd, u0, 1], [hw, hd, u0 + 0.5, 1]];
      for (const [x, z, u, v] of pts) { pos.push(d.x + x * c - z * s, y, d.z + x * s + z * c); uv.push(u, v * 0.98 + 0.01); }
      idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(this.decals.flatMap((d) => [d.o, d.o, d.o, d.o, d.o, d.o, d.o, d.o, d.o, d.o, d.o, d.o])), 3));
    return g;
  }
}
export const decalTex = () => paint("decal2", 256, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.55, "rgba(255,255,255,0.7)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  c.filter = "blur(10px)"; c.fillStyle = "#fff"; c.fillRect(150, 18, 84, 92); c.filter = "none";
}, false);
// decal material: white texture alpha * vertex colour (= per-decal opacity) -> warm dark shadow
let decalMat: THREE.ShaderMaterial | null = null;
export const decalMaterial = () => decalMat ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexColors: true,
  uniforms: { map: { value: decalTex() }, color: { value: new THREE.Color("#4A3826") } },
  vertexShader: "varying vec2 vUv; varying float vO; void main(){ vUv = uv; vO = color.r; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
  fragmentShader: "uniform sampler2D map; uniform vec3 color; varying vec2 vUv; varying float vO; void main(){ gl_FragColor = vec4(color, texture2D(map, vUv).a * vO); }" });

// ---------- low-poly builders (all go into a batch) ----------
export const SUNX = 0.705, SUNZ = -0.385; // ground shadow direction per metre of height (matches runtime SUN)
export function tree(b: SetBatch, x: number, z: number, h = 5.5, seed = 1) {
  const r = rnd(seed), trunk = lam(WORLD.trunk, { flat: true });
  b.geo(trunk, new THREE.CylinderGeometry(0.13, 0.2, h * 0.55, 6), [x, h * 0.275, z]);
  b.geo(trunk, new THREE.CylinderGeometry(0.06, 0.09, h * 0.3, 5), [x + 0.25, h * 0.55, z], [0, 0, -0.5]);
  const n = 4 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r(), R = 0.55 + r() * 0.6, rr = h * (0.2 + r() * 0.08);
    b.geo(lam(WORLD.leaf[i % 4], { flat: true }), new THREE.IcosahedronGeometry(rr, 0), [x + Math.cos(a) * R, h * (0.66 + r() * 0.18), z + Math.sin(a) * R * 0.8], [r() * 3, r() * 3, 0], [1, 0.85, 1]); }
  b.geo(lam(WORLD.leaf[2], { flat: true }), new THREE.IcosahedronGeometry(h * 0.24, 0), [x, h * 0.9, z], [0.4, 0.8, 0]);
  b.decal(x + SUNX * h * 0.45, z + SUNZ * h * 0.45, h * 0.55, h * 0.4, Math.atan2(SUNZ, SUNX), 0.5);
}
export function building(b: SetBatch, o: { x: number; z: number; w: number; h: number; d: number; color: string; shutter: string; rows: number; cols: number; door?: number; rotY?: number; seed?: number; roof?: boolean; skip?: (r: number, c: number) => boolean }) {
  const { x, z, w, h, d, rotY = 0 } = o, cy = Math.cos(rotY), sy = Math.sin(rotY);
  const at = (lx: number, ly: number, lz: number): V3 => [x + lx * cy + lz * sy, ly, z - lx * sy + lz * cy];
  b.box(lam("#ffffff", { map: T.stucco(o.color) }), [x, h / 2, z], [w, h, d], [0, rotY, 0], 3.2);
  b.box(lam(shade(o.color, 0.82)), at(0, 0.3, d / 2 + 0.02), [w + 0.04, 0.6, 0.06], [0, rotY, 0]);                 // plinth
  b.box(lam(shade(o.color, 1.06)), at(0, h - 0.12, d / 2 + 0.06), [w + 0.2, 0.22, 0.14], [0, rotY, 0]);             // cornice
  if (o.roof !== false) { const rg = new THREE.CylinderGeometry(0.01, (d / 2 + 0.5) * Math.SQRT2, 1.6, 4, 1); rg.rotateY(Math.PI / 4);
    b.geo(lam("#ffffff", { map: T.roof(), flat: true }), rg, at(0, h + 0.8, 0), [0, rotY, 0], [(w + 0.6) / (d + 1), 1, 1]);
    b.box(lam(shade(o.color, 0.9)), at(w * 0.28, h + 1.3, -d * 0.1), [0.5, 1.2, 0.5], [0, rotY, 0]); }
  const glass = lam("#ffffff", { map: T.glass() }), frame = lam("#F1E9D8"), sh = lam("#ffffff", { map: T.shutter(o.shutter) });
  const gx = w / o.cols, gy = (h - 1.2) / o.rows;
  for (let r = 0; r < o.rows; r++) for (let c = 0; c < o.cols; c++) {
    if (o.skip?.(r, c)) continue;
    const lx = -w / 2 + gx * (c + 0.5), ly = 1.0 + gy * (r + 0.5) + (r === 0 && o.door === c ? -0.35 : 0);
    if (r === 0 && o.door === c) { b.box(lam(WORLD.woodDark, { map: T.wood("#7A5236") }), at(lx, 1.15, d / 2 + 0.01), [1.0, 2.3, 0.08], [0, rotY, 0]); b.box(frame, at(lx, 2.36, d / 2 + 0.04), [1.2, 0.14, 0.1], [0, rotY, 0]); continue; }
    b.box(glass, at(lx, ly, d / 2 + 0.005), [0.78, 1.15, 0.04], [0, rotY, 0], 1, false);
    b.box(frame, at(lx, ly - 0.62, d / 2 + 0.08), [0.98, 0.1, 0.18], [0, rotY, 0]);                                    // sill
    b.box(frame, at(lx, ly + 0.62, d / 2 + 0.03), [0.9, 0.08, 0.08], [0, rotY, 0]);
    for (const s of [-1, 1]) b.box(sh, at(lx + s * 0.66, ly, d / 2 + 0.05), [0.46, 1.25, 0.05], [0, rotY + s * 0.18, 0], 1, false);
  }
  b.decal(...(at(w * 0.15, 0, d / 2 + 0.6).filter((_, i) => i !== 1) as [number, number]), w * 1.05, 1.6, -rotY, 0.35, false);
}
export function bench(b: SetBatch, x: number, z: number, rotY = 0) {
  const wood = lam("#ffffff", { map: T.wood(WORLD.wood) }), iron = lam(WORLD.iron), c = Math.cos(rotY), s = Math.sin(rotY), at = (lx: number, ly: number, lz: number): V3 => [x + lx * c + lz * s, ly, z - lx * s + lz * c];
  for (let i = 0; i < 3; i++) b.box(wood, at(0, 0.48, -0.15 + i * 0.16), [1.7, 0.05, 0.13], [0, rotY, 0]);
  for (let i = 0; i < 2; i++) b.box(wood, at(0, 0.7 + i * 0.17, -0.33), [1.7, 0.12, 0.04], [0.15, rotY, 0]);
  for (const sx of [-0.75, 0.75]) { b.box(iron, at(sx, 0.24, 0), [0.06, 0.48, 0.5], [0, rotY, 0]); b.box(iron, at(sx, 0.62, -0.33), [0.06, 0.6, 0.05], [0.15, rotY, 0]); }
  b.decal(x + 0.2, z - 0.05, 2.1, 0.9, -rotY, 0.45, false);
}
export function bicycle(b: SetBatch, x: number, z: number, rotY = 0, color = "#5F7F8E") {
  const fr = lam(color), tire = lam(WORLD.tire), c = Math.cos(rotY), s = Math.sin(rotY), at = (lx: number, ly: number): V3 => [x + lx * c, ly, z - lx * s];
  for (const lx of [-0.55, 0.55]) b.geo(tire, new THREE.TorusGeometry(0.34, 0.04, 6, 20), at(lx, 0.36), [0, rotY, 0]);
  const bar = (a: [number, number], q: [number, number]) => { const dx = q[0] - a[0], dy = q[1] - a[1], L = Math.hypot(dx, dy); b.geo(fr, new THREE.CylinderGeometry(0.025, 0.025, L, 5), at((a[0] + q[0]) / 2, (a[1] + q[1]) / 2), [0, rotY, Math.atan2(dy, dx) - Math.PI / 2]); };
  bar([-0.55, 0.36], [-0.05, 0.36]); bar([-0.05, 0.36], [0.4, 0.78]); bar([-0.55, 0.36], [-0.2, 0.8]); bar([-0.2, 0.8], [0.4, 0.78]); bar([-0.05, 0.36], [-0.2, 0.8]); bar([0.4, 0.78], [0.55, 0.36]); bar([0.4, 0.78], [0.36, 0.98]);
  b.box(lam("#2E2A28"), at(-0.2, 0.86), [0.26, 0.06, 0.1], [0, rotY, 0]); b.box(fr, at(0.36, 1.0), [0.06, 0.04, 0.5], [0, rotY, 0]);
  b.decal(x + 0.25, z - 0.1, 1.9, 0.45, -rotY, 0.35, true);
}
export function lampPost(b: SetBatch, x: number, z: number, h = 3.6) {
  const iron = lam(WORLD.iron, { flat: true });
  b.geo(iron, new THREE.CylinderGeometry(0.06, 0.1, h, 8), [x, h / 2, z]); b.geo(iron, new THREE.CylinderGeometry(0.14, 0.18, 0.3, 8), [x, 0.15, z]);
  b.geo(lam("#FFF1CF", { emissive: "#6A5530" }), new THREE.CylinderGeometry(0.2, 0.12, 0.42, 6), [x, h + 0.2, z]); b.geo(iron, new THREE.ConeGeometry(0.28, 0.22, 6), [x, h + 0.5, z]);
  b.decal(x + SUNX * h * 0.5, z + SUNZ * h * 0.5, h * 0.95, 0.22, Math.atan2(SUNZ, SUNX), 0.4, false);
}
export function awning(b: SetBatch, x: number, y: number, z: number, w: number, a: string, c2: string) {
  b.geo(lam("#ffffff", { map: T.stripes(a, c2), side: THREE.DoubleSide }), boxGeo(w, 0.05, 1.2, 1), [x, y, z + 0.55], [0.45, 0, 0]);
  b.box(lam(a), [x, y - 0.27, z + 1.08], [w, 0.22, 0.04], [0, 0, 0], 1, false);
}
export function planter(b: SetBatch, x: number, z: number, s = 1, seed = 2) {
  const r = rnd(seed); b.geo(lam(WORLD.terracotta, { flat: true }), new THREE.CylinderGeometry(0.32 * s, 0.24 * s, 0.5 * s, 8), [x, 0.25 * s, z]);
  for (let i = 0; i < 4; i++) b.geo(lam(WORLD.leaf[i % 4], { flat: true }), new THREE.IcosahedronGeometry(0.22 * s, 0), [x + (r() - 0.5) * 0.3 * s, 0.6 * s + r() * 0.2 * s, z + (r() - 0.5) * 0.3 * s]);
  b.decal(x + 0.2 * s, z - 0.1 * s, 0.9 * s, 0.6 * s, 0, 0.45);
}
export function flowerBox(b: SetBatch, x: number, y: number, z: number, w: number, seed = 3) {
  const r = rnd(seed); b.box(lam(WORLD.terracotta), [x, y + 0.14, z], [w, 0.28, 0.3]);
  const cols = ["#E85D6C", "#F29BB5", "#F5C542", "#E8456B", "#FFFFFF", "#C46BD6"];
  for (let i = 0; i < Math.round(w * 9); i++) { const fx = x - w / 2 + 0.06 + r() * (w - 0.12), fz = z + (r() - 0.5) * 0.2;
    b.geo(lam(WORLD.leaf[i % 4], { flat: true }), new THREE.IcosahedronGeometry(0.075 + r() * 0.04, 0), [fx, y + 0.32 + r() * 0.06, fz]);
    if (r() > 0.35) b.geo(lam(cols[Math.floor(r() * cols.length)], { flat: true }), new THREE.IcosahedronGeometry(0.05 + r() * 0.03, 0), [fx + (r() - 0.5) * 0.08, y + 0.42 + r() * 0.1, fz + 0.04]); }
}
