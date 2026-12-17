// v10.1 HD interior kit for fast frameloop="never" scenes (RenderOnFrame): lightweight procedural geometry + cached painted canvas
// textures, no ModelGLB (its loader counts useFrame ticks), no shadow maps, no full-room transparent layers.
// Quality rules (rules/ACTION-LIBRARY.md "v10.1 set quality"): no stacked-sphere plants, no flat uniform books, no blank cutout doors,
// every foot / prop sits on a contact shadow, background ink is muted brown and thinner than the characters' ink.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ToonMesh, inkEdges, TOON_RAMP } from "./toon";

type V3 = [number, number, number];
export const BG_INK = "#3a281d";   // muted dark brown for set outlines (characters keep INK8 / INK9)
export const FAR_INK = "#5b4232";  // even softer for distant trim
const rnd = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };

/* ---------------- cached painted textures ---------------- */
const TEX = new Map<string, THREE.CanvasTexture>();
export function paintTex(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void, repeat = false): THREE.CanvasTexture {
  const hit = TEX.get(key); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  TEX.set(key, t); return t;
}
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const GEO = new Map<string, THREE.BufferGeometry>();
const geo = <T extends THREE.BufferGeometry>(key: string, make: () => T): T => { let g = GEO.get(key); if (!g) { g = make(); GEO.set(key, g); } return g as T; };

// Box with muted thin ink (crease edges only, no hull): the background never out-inks the characters
export const IBox: React.FC<{ p: V3; s: V3; color: string; rot?: V3; ink?: string; line?: number }> = ({ p, s, color, rot, ink = BG_INK, line = 1.5 }) =>
  <ToonMesh geo={UNIT} p={p} s={s} rot={rot} color={color} ink={ink} line={line} crease={40} noHull />;

// Plane whose UVs are in world units (u = x / tileW, v = y / tileH): neighbouring quads share one texture with no seams
const worldQuad = (x0: number, x1: number, y0: number, y1: number, tw: number, th: number) => geo(`wq${[x0, x1, y0, y1, tw, th].join(",")}`, () => {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0), pos = g.attributes.position, uv = g.attributes.uv, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + cx) / tw, (pos.getY(i) + cy) / th);
  g.translate(cx, cy, 0); return g;
});
const Quad: React.FC<{ x0: number; x1: number; y0: number; y1: number; z: number; tw: number; th: number; map: THREE.Texture; lit?: boolean }> = ({ x0, x1, y0, y1, z, tw, th, map, lit = true }) => (
  <mesh geometry={worldQuad(x0, x1, y0, y1, tw, th)} position={[0, 0, z]}>{lit ? <meshToonMaterial map={map} gradientMap={TOON_RAMP} /> : <meshBasicMaterial map={map} />}</mesh>
);

/* ---------------- floor: varied planks, soft grain, muted seams (low-contrast lines + mipmaps = no shimmer) ---------------- */
const plankTex = (base: string) => paintTex(`plank10|${base}`, 1024, 1024, (c, W, H) => {
  const r = rnd(11), rows = 8, rh = H / rows, b = new THREE.Color(base);
  for (let i = 0; i < rows; i++) {
    let x = -r() * W * 0.5;
    while (x < W) {
      const len = W * (0.38 + r() * 0.5), k = 0.86 + r() * 0.24, col = b.clone().multiplyScalar(k);
      c.fillStyle = "#" + col.getHexString(); c.fillRect(x, i * rh, len, rh);
      c.strokeStyle = `rgba(60,30,15,${0.06 + r() * 0.06})`; c.lineWidth = 2;
      for (let g = 0; g < 7; g++) { const y = i * rh + rh * (0.15 + 0.7 * r()); c.beginPath(); c.moveTo(x, y); for (let s = 1; s <= 6; s++) c.lineTo(x + (len * s) / 6, y + Math.sin(s * 1.7 + g) * rh * 0.05); c.stroke(); }
      if (r() > 0.7) { const kx = x + len * (0.2 + 0.6 * r()), ky = i * rh + rh * 0.5; c.strokeStyle = "rgba(70,35,15,.22)"; c.lineWidth = 2; c.beginPath(); c.ellipse(kx, ky, rh * 0.18, rh * 0.1, 0, 0, 7); c.stroke(); }
      c.fillStyle = "rgba(55,28,14,.55)"; c.fillRect(x, i * rh, 3, rh); // butt joint
      x += len;
    }
    c.fillStyle = "rgba(55,28,14,.5)"; c.fillRect(0, i * rh, W, 3); c.fillStyle = "rgba(255,225,190,.10)"; c.fillRect(0, i * rh + 3, W, 2);
  }
}, true);
export const PlankFloor: React.FC<{ w: number; d: number; z0: number; base?: string; tile?: number }> = ({ w, d, z0, base = "#8f5030", tile = 4 }) => {
  const g = geo(`floor${w},${d},${tile}`, () => { const q = new THREE.PlaneGeometry(w, d), uv = q.attributes.uv, pos = q.attributes.position; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / tile, pos.getY(i) / tile); return q; });
  return <mesh geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, z0 + d / 2]}><meshToonMaterial map={plankTex(base)} gradientMap={TOON_RAMP} /></mesh>;
};

/* ---------------- back wall: wallpaper over wainscot panels, chair rail, baseboard, cornice + ceiling; door hole from separate quads ---------------- */
const wallpaperTex = (base: string) => paintTex(`paper10|${base}`, 512, 1024, (c, W, H) => {
  c.fillStyle = base; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,240,210,.10)"; c.fillRect(W * 0.08, 0, W * 0.34, H);           // broad soft stripe
  c.fillStyle = "rgba(120,60,20,.07)"; c.fillRect(W * 0.58, 0, W * 0.08, H);
  c.strokeStyle = "rgba(110,55,20,.16)"; c.lineWidth = 3; for (const x of [W * 0.5, W]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  const r = rnd(5); c.fillStyle = "rgba(255,235,200,.12)";                                 // faint damask dots
  for (let y = 40; y < H; y += 128) for (const x of [W * 0.25, W * 0.75]) { const yy = y + (x > W / 2 ? 64 : 0); c.beginPath(); c.ellipse(x, yy, 14, 22, 0, 0, 7); c.fill(); }
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${r() > 0.5 ? "255,240,220" : "90,45,20"},${0.03 + r() * 0.03})`; c.fillRect(r() * W, r() * H, 2, 2); }
}, true);
const wainscotTex = (base: string) => paintTex(`wains10|${base}`, 1024, 1024, (c, W, H) => {
  c.fillStyle = base; c.fillRect(0, 0, W, H);
  const m = 70, pw = W - 2 * m, ph = H - 2 * m, dk = "rgba(40,18,8,.45)", lt = "rgba(255,220,180,.22)";
  c.fillStyle = "rgba(0,0,0,.06)"; c.fillRect(m, m, pw, ph);
  c.lineWidth = 10; c.strokeStyle = lt; c.beginPath(); c.moveTo(m, H - m); c.lineTo(m, m); c.lineTo(W - m, m); c.stroke();      // bevel: lit top-left
  c.strokeStyle = dk; c.beginPath(); c.moveTo(W - m, m); c.lineTo(W - m, H - m); c.lineTo(m, H - m); c.stroke();                 // shadowed bottom-right
  c.strokeStyle = "rgba(40,18,8,.25)"; c.lineWidth = 3; c.strokeRect(m + 22, m + 22, pw - 44, ph - 44);
  c.strokeStyle = "rgba(60,30,15,.08)"; c.lineWidth = 2; for (let y = m + 40; y < H - m; y += 26) { c.beginPath(); c.moveTo(m + 30, y); c.bezierCurveTo(W * 0.4, y + 6, W * 0.6, y - 6, W - m - 30, y + 2); c.stroke(); }
}, true);
export type Door = { x: number; w: number; h: number };
export const RoomWall: React.FC<{ z: number; x0: number; x1: number; top?: number; wainscot?: number; door?: Door; paper?: string; panel?: string; trim?: string }> = ({ z, x0, x1, top = 9.4, wainscot = 2.3, door, paper = "#c98d55", panel = "#7a4527", trim = "#5e3520" }) => {
  const pT = wallpaperTex(paper), wT = wainscotTex(panel);
  const dl = door ? door.x - door.w / 2 : x1 + 1, dr = door ? door.x + door.w / 2 : x1 + 1, dh = door?.h ?? 0;
  const spans: [number, number][] = door ? [[x0, dl], [dr, x1]] : [[x0, x1]];
  const ceilD = 26;
  return (<group>
    {spans.map(([a, b], i) => <React.Fragment key={i}>
      <Quad x0={a} x1={b} y0={0} y1={wainscot} z={z} tw={2.3} th={2.3} map={wT} />
      <Quad x0={a} x1={b} y0={wainscot} y1={door ? Math.min(top, dh) : top} z={z} tw={1.6} th={3.2} map={pT} />
      {/* rail + baseboard stop 0.04 short of the door casing (0.26 wide): a physical gap, never overlapping the trim */}
      {(() => { const ta = door && i === 1 ? a + 0.30 : a, tb = door && i === 0 ? b - 0.30 : b; return <>
        <IBox p={[(ta + tb) / 2, wainscot + 0.06, z + 0.07]} s={[tb - ta, 0.14, 0.14]} color={trim} />
        <IBox p={[(ta + tb) / 2, 0.15, z + 0.05]} s={[tb - ta, 0.3, 0.1]} color={shade(trim, 0.85)} />
      </>; })()}
    </React.Fragment>)}
    {door && dh < top ? <Quad x0={x0} x1={x1} y0={dh} y1={top} z={z} tw={1.6} th={3.2} map={pT} /> : null}
    {/* cornice: three stepped strips + ceiling */}
    <IBox p={[(x0 + x1) / 2, top - 0.12, z + 0.06]} s={[x1 - x0, 0.24, 0.12]} color={shade(paper, 1.08)} ink={FAR_INK} />
    <IBox p={[(x0 + x1) / 2, top + 0.06, z + 0.14]} s={[x1 - x0, 0.14, 0.28]} color={shade(paper, 1.15)} ink={FAR_INK} />
    <IBox p={[(x0 + x1) / 2, top + 0.19, z + 0.24]} s={[x1 - x0, 0.12, 0.48]} color={shade(paper, 1.2)} ink={FAR_INK} />
    <mesh position={[(x0 + x1) / 2, top + 0.25, z + ceilD / 2]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[x1 - x0, ceilD]} /><meshBasicMaterial color="#e2c9a2" /></mesh>
  </group>);
};

/* ---------------- framed doorway: casing + head cap + plinths, wall reveal, hallway whose walls darken with depth ---------------- */
const depthTex = (from: string, to: string) => paintTex(`depth10|${from}|${to}`, 256, 64, (c, W, H) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, from); g.addColorStop(1, to); c.fillStyle = g; c.fillRect(0, 0, W, H); });
const hallEndTex = paintTex("hallend10", 256, 512, (c, W, H) => {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#2c1c14"); g.addColorStop(0.6, "#3d281b"); g.addColorStop(1, "#24170f"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "rgba(255,210,150,.10)"; c.beginPath(); c.ellipse(W * 0.5, H * 0.32, W * 0.35, H * 0.16, 0, 0, 7); c.fill();     // faint far light
  c.strokeStyle = "rgba(255,210,160,.16)"; c.lineWidth = 6; c.strokeRect(W * 0.3, H * 0.24, W * 0.4, H * 0.2);                     // far picture frame
});
export const FramedDoorway: React.FC<{ door: Door; z: number; depth?: number; casing?: string }> = ({ door, z, depth = 3.2, casing = "#e9d8b8" }) => {
  const { x, w, h } = door, l = x - w / 2, r = x + w / 2, cw = 0.26, sideL = depthTex("#6e4630", "#1c120c"), sideR = depthTex("#7a5038", "#1c120c");
  return (<group>
    <IBox p={[l - cw / 2, (h + 0.1) / 2, z + 0.07]} s={[cw, h + 0.1, 0.14]} color={casing} />
    <IBox p={[r + cw / 2, (h + 0.1) / 2, z + 0.07]} s={[cw, h + 0.1, 0.14]} color={casing} />
    <IBox p={[x, h + 0.22, z + 0.08]} s={[w + 2 * cw + 0.1, 0.28, 0.16]} color={casing} />
    <IBox p={[x, h + 0.41, z + 0.11]} s={[w + 2 * cw + 0.3, 0.1, 0.22]} color={shade(casing, 1.04)} />
    <IBox p={[l - cw / 2, 0.3, z + 0.09]} s={[cw + 0.06, 0.6, 0.18]} color={shade(casing, 0.9)} />
    <IBox p={[r + cw / 2, 0.3, z + 0.09]} s={[cw + 0.06, 0.6, 0.18]} color={shade(casing, 0.9)} />
    {/* reveal + hallway (unlit, darkening with depth) */}
    <mesh position={[l, h / 2, z - depth / 2]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[depth, h]} /><meshBasicMaterial map={sideL} /></mesh>
    <mesh position={[r, h / 2, z - depth / 2]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[depth, h]} /><meshBasicMaterial map={sideR} /></mesh>
    <mesh position={[x, h, z - depth / 2]} rotation={[Math.PI / 2, 0, Math.PI / 2]}><planeGeometry args={[depth, w]} /><meshBasicMaterial map={sideL} /></mesh>
    <mesh position={[x, 0.005, z - depth / 2]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}><planeGeometry args={[depth, w]} /><meshBasicMaterial map={depthTex("#5a3420", "#150d08")} /></mesh>
    <mesh position={[x, h / 2, z - depth]}><planeGeometry args={[w, h]} /><meshBasicMaterial map={hallEndTex} /></mesh>
  </group>);
};

/* ---------------- contact shadows + light pools (small cached decals; never full-room layers) ---------------- */
const shadowRound = paintTex("shadow10round", 256, 256, (c, W) => { const g = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); g.addColorStop(0, "rgba(30,14,6,.75)"); g.addColorStop(0.35, "rgba(30,14,6,.45)"); g.addColorStop(0.7, "rgba(30,14,6,.12)"); g.addColorStop(1, "rgba(30,14,6,0)"); c.fillStyle = g; c.fillRect(0, 0, W, W); });
// tight dark core for feet: steep falloff so shoes read planted on a warm floor at phone size
const shadowCore = paintTex("shadow10core", 256, 256, (c, W) => { const g = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); g.addColorStop(0, "rgba(22,9,3,.95)"); g.addColorStop(0.45, "rgba(22,9,3,.8)"); g.addColorStop(0.75, "rgba(22,9,3,.3)"); g.addColorStop(1, "rgba(22,9,3,0)"); c.fillStyle = g; c.fillRect(0, 0, W, W); });
const shadowRect = paintTex("shadow10rect", 256, 256, (c, W) => { c.filter = "blur(22px)"; c.fillStyle = "rgba(30,14,6,.7)"; c.fillRect(W * 0.2, W * 0.2, W * 0.6, W * 0.6); c.filter = "none"; });
export const ContactShadow: React.FC<{ p: V3; w: number; d: number; o?: number; rect?: boolean; vertical?: boolean; core?: boolean }> = ({ p, w, d, o = 1, rect, vertical, core }) => (
  <mesh position={vertical ? [p[0], p[1], p[2] + 0.015] : [p[0], p[1] + 0.012, p[2]]} rotation={vertical ? [0, 0, 0] : [-Math.PI / 2, 0, 0]} renderOrder={2}>
    <planeGeometry args={[w, d]} />
    <meshBasicMaterial map={rect ? shadowRect : core ? shadowCore : shadowRound} transparent opacity={o} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
  </mesh>
);
const glowTex = paintTex("glow10", 256, 256, (c, W) => { const g = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); g.addColorStop(0, "rgba(255,214,150,.9)"); g.addColorStop(0.3, "rgba(255,190,120,.45)"); g.addColorStop(0.7, "rgba(255,170,100,.1)"); g.addColorStop(1, "rgba(255,170,100,0)"); c.fillStyle = g; c.fillRect(0, 0, W, W); });
export const LightPool: React.FC<{ p: V3; w: number; h: number; o?: number; floor?: boolean }> = ({ p, w, h, o = 0.5, floor }) => (
  <mesh position={floor ? [p[0], p[1] + 0.014, p[2]] : [p[0], p[1], p[2] + 0.02]} rotation={floor ? [-Math.PI / 2, 0, 0] : [0, 0, 0]} renderOrder={3}>
    <planeGeometry args={[w, h]} />
    <meshBasicMaterial map={glowTex} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} />
  </mesh>
);

/* ---------------- floor lamp with a painted warm glow on the wall and floor ---------------- */
export const FloorLampHD: React.FC<{ p: V3; h?: number; wallZ: number }> = ({ p, h = 3.1, wallZ }) => {
  const base = geo("lampbase10", () => new THREE.CylinderGeometry(0.3, 0.36, 0.12, 28)), pole = geo("lamppole10", () => new THREE.CylinderGeometry(0.035, 0.035, 1, 10));
  const shadeG = geo("lampshade10", () => new THREE.CylinderGeometry(0.3, 0.5, 0.62, 32, 1, true));
  return (<group>
    <group position={p}>
      <ToonMesh geo={base} p={[0, 0.06, 0]} color="#3b2a22" ink={BG_INK} line={1.5} crease={50} noHull />
      <ToonMesh geo={pole} p={[0, h / 2, 0]} s={[1, h, 1]} color="#a58a5c" ink={BG_INK} line={1.2} crease={80} noHull />
      <mesh geometry={shadeG} position={[0, h + 0.18, 0]}><meshBasicMaterial color="#ffe3b0" side={THREE.DoubleSide} /></mesh>
      <ToonMesh geo={shadeG} p={[0, h + 0.18, 0]} s={1.01} color="#f4dcae" ink={BG_INK} line={1.5} crease={50} emissive="#ffcf8a" ei={0.45} />
      <LightPool p={[0, h + 0.18, 0.05]} w={1.7} h={1.5} o={0.35} />
    </group>
    <LightPool p={[p[0], h + 0.4, wallZ]} w={4.2} h={4.6} o={0.42} />
    <LightPool p={[p[0], 0, p[2] + 0.5]} w={3.6} h={2.6} o={0.3} floor />
    <ContactShadow p={[p[0], 0, p[2]]} w={0.95} d={0.7} o={0.8} />
  </group>);
};

/* ---------------- bookshelf: carcass, recessed back with painted lip shadows, varied / leaning / stacked books with spine bands ---------------- */
const BOOK_COLS = ["#a63a32", "#2f5a8c", "#c99a3a", "#2f7a55", "#6a4a8c", "#c4672f", "#e7dcc4", "#2b3350", "#8a2f4a", "#4f7d8a"];
// All spines live in ONE cached atlas (10 colours x 4 styles + page + 10 side colours, 64x256 cells) so the whole shelf of
// books is one merged mesh + one merged outline object: ~2 draw calls instead of ~7 per book.
const PAGE = "#efe2c4", ACOLS = 8, CW = 64, CH = 256, NCELL = BOOK_COLS.length * 4 + 1 + BOOK_COLS.length, AROWS = Math.ceil(NCELL / ACOLS), PAD = 4;
const drawSpine = (c: CanvasRenderingContext2D, W: number, H: number, col: string, style: number) => {
  c.fillStyle = col; c.fillRect(0, 0, W, H);
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "rgba(0,0,0,.22)"); g.addColorStop(0.35, "rgba(255,255,255,.08)"); g.addColorStop(1, "rgba(0,0,0,.28)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const band = style % 3 === 0 ? "#e8c66a" : style % 3 === 1 ? "rgba(20,10,5,.55)" : "rgba(255,245,225,.8)";
  c.fillStyle = band; c.fillRect(0, H * 0.08, W, H * 0.035); c.fillRect(0, H * 0.86, W, H * 0.035); if (style % 2) c.fillRect(0, H * 0.13, W, H * 0.015);
  if (style !== 2) { c.fillStyle = "rgba(245,235,210,.85)"; c.fillRect(W * 0.2, H * 0.36, W * 0.6, H * 0.2); c.fillStyle = "rgba(40,25,15,.5)"; for (let i = 0; i < 3; i++) c.fillRect(W * 0.28, H * (0.39 + i * 0.05), W * 0.44, H * 0.012); }
};
const spineCell = (ci: number, style: number) => ci * 4 + style, PAGE_CELL = BOOK_COLS.length * 4, sideCell = (ci: number) => PAGE_CELL + 1 + ci;
const bookAtlas = () => paintTex("bookatlas10", ACOLS * CW, AROWS * CH, (c) => {
  BOOK_COLS.forEach((col, ci) => {
    for (let st = 0; st < 4; st++) { const k = spineCell(ci, st), x = (k % ACOLS) * CW, y = Math.floor(k / ACOLS) * CH;
      c.fillStyle = col; c.fillRect(x, y, CW, CH);                                       // padding = base colour (no mip bleed from neighbours)
      c.save(); c.translate(x + PAD, y + PAD); c.beginPath(); c.rect(0, 0, CW - 2 * PAD, CH - 2 * PAD); c.clip(); drawSpine(c, CW - 2 * PAD, CH - 2 * PAD, col, st); c.restore(); }
    const k = sideCell(ci); c.fillStyle = shade(col, 0.82); c.fillRect((k % ACOLS) * CW, Math.floor(k / ACOLS) * CH, CW, CH);
  });
  c.fillStyle = PAGE; c.fillRect((PAGE_CELL % ACOLS) * CW, Math.floor(PAGE_CELL / ACOLS) * CH, CW, CH);
});
const cellUV = (k: number, inset: number): [number, number, number, number] => { const W = ACOLS * CW, H = AROWS * CH, x = (k % ACOLS) * CW, y = Math.floor(k / ACOLS) * CH;
  return [(x + inset) / W, (x + CW - inset) / W, 1 - (y + CH - inset) / H, 1 - (y + inset) / H]; };
let bookMatOne: THREE.MeshToonMaterial | null = null;
const bookMaterial = () => (bookMatOne ??= new THREE.MeshToonMaterial({ map: bookAtlas(), gradientMap: TOON_RAMP }));
type BookSpec = { p: V3; s: V3; rotZ?: number; col: string; style: number };
// box faces: +x page, -x side, +y page, -y page, +z spine, -z side
const bookGeometry = (b: BookSpec) => {
  const g = UNIT.clone(), uv = g.attributes.uv as THREE.BufferAttribute, ci = Math.max(0, BOOK_COLS.indexOf(b.col));
  const faceCell = [PAGE_CELL, sideCell(ci), PAGE_CELL, PAGE_CELL, spineCell(ci, b.style), sideCell(ci)];
  for (let f = 0; f < 6; f++) { const [u0, u1, v0, v1] = cellUV(faceCell[f], f === 4 ? PAD : CW / 2 - 1);
    for (let i = 4 * f; i < 4 * f + 4; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0)); }
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...b.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, b.rotZ ?? 0)), new THREE.Vector3(...b.s)));
  return g;
};
const BookRows: React.FC<{ books: BookSpec[] }> = ({ books }) => {
  const { size } = useThree();
  const merged = useMemo(() => mergeGeometries(books.map(bookGeometry), false)!, [books]);
  const seg = useMemo(() => inkEdges(merged, 40, 1.1, [size.width, size.height], "#2a1a12"), [merged, size.width, size.height]);
  return <group><mesh geometry={merged} material={bookMaterial()} /><primitive object={seg} /></group>;
};
const backTex = (rows: number, wood: string) => paintTex(`shelfback10|${rows}|${wood}`, 256, 512, (c, W, H) => {
  c.fillStyle = shade(wood, 0.62); c.fillRect(0, 0, W, H);
  c.strokeStyle = "rgba(0,0,0,.12)"; c.lineWidth = 2; for (let x = 0; x < W; x += 42) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let r = 1; r <= rows; r++) { const y = H - (r / rows) * H; const g = c.createLinearGradient(0, y, 0, y + H / rows * 0.4); g.addColorStop(0, "rgba(10,4,0,.6)"); g.addColorStop(1, "rgba(10,4,0,0)"); c.fillStyle = g; c.fillRect(0, y, W, H / rows * 0.4); }
});
export const BookshelfHD: React.FC<{ p: V3; w?: number; h?: number; rows?: number; seed?: number; wood?: string }> = ({ p, w = 2.8, h = 5.2, rows = 4, seed = 3, wood = "#7a4728" }) => {
  const d = 0.72, t = 0.12, inW = w - 2 * t, base = 0.35, top = 0.22, rowH = (h - base - top) / rows;
  const books = useMemo(() => {
    const r = rnd(seed * 97 + 13), out: BookSpec[] = [];
    for (let row = 0; row < rows; row++) {
      const y0 = base + row * rowH + 0.06; let x = -inW / 2 + 0.06; const xEnd = inW / 2 - 0.06;
      const stackAt = r() > 0.55 ? 0.3 + r() * 0.4 : -1;
      while (x < xEnd - 0.12) {
        const col = BOOK_COLS[Math.floor(r() * BOOK_COLS.length)], style = Math.floor(r() * 4);
        if (stackAt > 0 && x > -inW / 2 + inW * stackAt && x < -inW / 2 + inW * stackAt + 0.3) { // horizontal stack of 2-3 books
          let yy = y0; const n = 2 + Math.floor(r() * 2), L = 0.48 + r() * 0.12;
          for (let k = 0; k < n; k++) { const th = 0.08 + r() * 0.05; out.push({ p: [x + L / 2, yy + th / 2, 0.02], s: [L, th, 0.46], rotZ: 0, col: BOOK_COLS[Math.floor(r() * BOOK_COLS.length)], style: Math.floor(r() * 4) }); yy += th; }
          x += L + 0.05; continue;
        }
        const bw = 0.09 + r() * 0.12, bh = rowH * (0.62 + r() * 0.28), bd = 0.42 + r() * 0.12;
        if (x + bw > xEnd) break;
        out.push({ p: [x + bw / 2, y0 + bh / 2, 0.02 - (0.5 - bd) * 0.5], s: [bw, bh, bd], col, style });
        x += bw + 0.008;
        if (r() > 0.88 && x < xEnd - 0.5) x += 0.18 + r() * 0.2; // occasional gap
      }
      // leaning book against the last upright one
      const last = out[out.length - 1];
      if (last && x < xEnd - 0.25) { const bh = rowH * 0.75, bw = 0.11, ang = -0.32; const px = x + Math.sin(-ang) * bh / 2 + bw / 2 + 0.01; out.push({ p: [px, y0 + Math.cos(ang) * bh / 2 + 0.02, 0.02], s: [bw, bh, 0.46], rotZ: ang, col: BOOK_COLS[(row * 3 + seed) % BOOK_COLS.length], style: 1 }); }
    }
    return out;
  }, [seed, rows, rowH, inW]);
  return (<group position={p}>
    <ContactShadow p={[0, 0, 0.1]} w={w + 0.7} d={d + 0.6} o={0.9} rect />
    <ContactShadow p={[0, h * 0.5, -d / 2 - 0.02]} w={w + 0.5} d={h + 0.3} o={0.55} rect vertical />
    <IBox p={[-w / 2 + t / 2, h / 2, 0]} s={[t, h, d]} color={wood} />
    <IBox p={[w / 2 - t / 2, h / 2, 0]} s={[t, h, d]} color={wood} />
    <IBox p={[0, h - top / 2, 0.02]} s={[w + 0.14, top, d + 0.08]} color={shade(wood, 1.08)} />
    <IBox p={[0, base / 2, 0.02]} s={[w + 0.06, base, d + 0.04]} color={shade(wood, 0.9)} />
    <mesh position={[0, h / 2, -d / 2 + 0.03]}><planeGeometry args={[inW, h - 0.05]} /><meshToonMaterial map={backTex(rows, wood)} gradientMap={TOON_RAMP} /></mesh>
    {Array.from({ length: rows - 1 }, (_, i) => <IBox key={i} p={[0, base + (i + 1) * rowH, 0]} s={[inW, 0.07, d - 0.06]} color={shade(wood, 1.04)} />)}
    {Array.from({ length: rows - 1 }, (_, i) => <IBox key={`l${i}`} p={[0, base + (i + 1) * rowH - 0.03, d / 2 - 0.04]} s={[inW, 0.13, 0.06]} color={shade(wood, 0.92)} />)}
    <BookRows books={books} />
  </group>);
};

/* ---------------- potted plants: rimmed terracotta lathe pot, dark soil, painted leaves on angled stems (two kinds) ---------------- */
const potGeo = geo("pot10", () => new THREE.LatheGeometry([[0, 0], [0.26, 0], [0.3, 0.06], [0.37, 0.58], [0.43, 0.6], [0.45, 0.74], [0.39, 0.75], [0.37, 0.68]].map(([x, y]) => new THREE.Vector2(x, y)), 32));
const soilTex = paintTex("soil10", 128, 128, (c, W) => { c.fillStyle = "#3a2416"; c.fillRect(0, 0, W, W); const r = rnd(9); for (let i = 0; i < 260; i++) { c.fillStyle = r() > 0.5 ? "rgba(20,10,4,.6)" : "rgba(110,75,45,.5)"; c.beginPath(); c.arc(r() * W, r() * W, 1 + r() * 2.5, 0, 7); c.fill(); } });
const broadLeaf = (col: string) => paintTex(`leafB10|${col}`, 256, 512, (c, W, H) => {
  const path = () => { c.beginPath(); c.moveTo(W / 2, H * 0.98); c.bezierCurveTo(W * 0.02, H * 0.7, W * 0.08, H * 0.2, W / 2, H * 0.02); c.bezierCurveTo(W * 0.92, H * 0.2, W * 0.98, H * 0.7, W / 2, H * 0.98); c.closePath(); };
  const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, shade(col, 0.8)); g.addColorStop(0.5, shade(col, 1.12)); g.addColorStop(1, shade(col, 0.9)); c.fillStyle = g; path(); c.fill();
  c.save(); path(); c.clip(); c.strokeStyle = "rgba(230,255,200,.35)"; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, H * 0.97); c.quadraticCurveTo(W * 0.52, H * 0.5, W / 2, H * 0.05); c.stroke();
  c.strokeStyle = "rgba(20,50,25,.25)"; c.lineWidth = 3; for (let k = 1; k < 8; k++) { const y = H * (0.9 - k * 0.1); c.beginPath(); c.moveTo(W / 2, y); c.quadraticCurveTo(W * 0.3, y - H * 0.05, W * 0.12, y - H * 0.1); c.moveTo(W / 2, y); c.quadraticCurveTo(W * 0.7, y - H * 0.05, W * 0.88, y - H * 0.1); c.stroke(); } c.restore();
  c.strokeStyle = "#1d3b22"; c.lineWidth = 9; path(); c.stroke();
});
const bladeLeaf = (col: string) => paintTex(`leafS10|${col}`, 128, 512, (c, W, H) => {
  const path = () => { c.beginPath(); c.moveTo(W * 0.18, H); c.bezierCurveTo(W * 0.05, H * 0.6, W * 0.3, H * 0.2, W / 2, 0); c.bezierCurveTo(W * 0.7, H * 0.2, W * 0.95, H * 0.6, W * 0.82, H); c.closePath(); };
  c.fillStyle = col; path(); c.fill(); c.save(); path(); c.clip();
  c.strokeStyle = "rgba(190,220,150,.35)"; c.lineWidth = 5; for (let y = 30; y < H; y += 34) { c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(W / 2, y - 12, W, y + 4); c.stroke(); }
  c.strokeStyle = "#d9c45a"; c.lineWidth = 12; path(); c.stroke(); c.restore();
  c.strokeStyle = "#1d3b22"; c.lineWidth = 7; path(); c.stroke();
});
const leafPlane = (w: number, h: number) => geo(`leafplane${w},${h}`, () => { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); return g; });
const stemGeo = geo("stem10", () => { const g = new THREE.CylinderGeometry(0.018, 0.026, 1, 6); g.translate(0, 0.5, 0); return g; });
export const PottedPlantHD: React.FC<{ p: V3; kind?: "broad" | "snake"; s?: number; seed?: number; pot?: string }> = ({ p, kind = "broad", s = 1, seed = 1, pot = "#c4643a" }) => {
  const leaves = useMemo(() => {
    const r = rnd(seed * 31 + 7), out: { yaw: number; tilt: number; len: number; stem: number; w: number; h: number; col: string }[] = [];
    const n = kind === "broad" ? 11 : 8, cols = kind === "broad" ? ["#2f7d43", "#3a8f4f", "#276b3a", "#45a05a"] : ["#2d6b3e", "#357a47", "#2a5f39"];
    for (let i = 0; i < n; i++) {
      const yaw = (i / n) * Math.PI * 2 + r() * 0.6, outer = kind === "broad" ? 0.25 + 0.55 * (i % 3) / 2 : 0.05 + r() * 0.15;
      out.push({ yaw, tilt: kind === "broad" ? 0.25 + outer * 0.9 + r() * 0.2 : outer, len: kind === "broad" ? 0.25 + r() * 0.6 : 0, stem: kind === "broad" ? 0.35 + (1 - outer) * 0.7 + r() * 0.25 : 0,
        w: kind === "broad" ? 0.36 + r() * 0.12 : 0.17 + r() * 0.05, h: kind === "broad" ? 0.62 + r() * 0.2 : 1.1 + r() * 0.7, col: cols[i % cols.length] });
    }
    return out;
  }, [seed, kind]);
  return (<group position={p} scale={s}>
    <ContactShadow p={[0, 0, 0.05]} w={1.25} d={0.85} o={0.9} />
    <ToonMesh geo={potGeo} color={pot} ink={BG_INK} line={1.5} hull={1.2} crease={60} />
    <mesh position={[0, 0.68, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.37, 24]} /><meshToonMaterial map={soilTex} gradientMap={TOON_RAMP} /></mesh>
    {leaves.map((l, i) => {
      const tex = kind === "broad" ? broadLeaf(l.col) : bladeLeaf(l.col);
      const sx = Math.sin(l.yaw), sz = Math.cos(l.yaw), base: V3 = [sx * 0.06, 0.68, sz * 0.06];
      const tip: V3 = [base[0] + sx * Math.sin(l.tilt) * l.stem, base[1] + Math.cos(l.tilt) * l.stem, base[2] + sz * Math.sin(l.tilt) * l.stem];
      return (<group key={i}>
        {kind === "broad" ? <group position={base} rotation={[0, l.yaw, 0]}><mesh geometry={stemGeo} rotation={[l.tilt, 0, 0]} scale={[1, l.stem, 1]}><meshToonMaterial color="#2f5a2c" gradientMap={TOON_RAMP} /></mesh></group> : null}
        <group position={kind === "broad" ? tip : base} rotation={[0, l.yaw, 0]}>
          <mesh geometry={leafPlane(l.w, l.h)} rotation={[l.tilt + (kind === "broad" ? 0.35 : 0), 0, 0]}><meshToonMaterial map={tex} gradientMap={TOON_RAMP} side={THREE.DoubleSide} alphaTest={0.5} transparent={false} /></mesh>
        </group>
      </group>);
    })}
  </group>);
};
