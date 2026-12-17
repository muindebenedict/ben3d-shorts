import React, { useMemo } from "react";
import * as THREE from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { useThree } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const INK = "#0b0d1a";
/* ---------- v9 world ink (opt-in per video: setWorldStyle("v9") or kit.setStyleV9()) ----------
   v8 (default, pixel-identical legacy): cool navy INK, linewidths as passed.
   v9: every outlined primitive (Box, Cyl, Ball, Ring, ToonMesh, RBox, InkGroup) uses the puppets' warm charcoal INK9 (#1e1714 = puppet INK8)
   at 1.3x the line weight, so 3D props, vehicles and furniture read as the same hand-inked world as the stick figures. */
export type WorldStyle = "v8" | "v9";
export const INK9 = "#1e1714";
let WSTYLE: WorldStyle = "v8";
export const setWorldStyle = (s: WorldStyle) => { WSTYLE = s; };
export const worldStyle = () => WSTYLE;
export const worldInk = () => (WSTYLE === "v9" ? INK9 : INK);
export const inkW = (line: number) => (WSTYLE === "v9" ? line * 1.3 : line);
const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();

// Toon box with thick ink outline (fat lines, width in px)
export const Box: React.FC<{ p: [number, number, number]; s: [number, number, number]; color: string; rot?: [number, number, number]; line?: number; opacity?: number }> = ({ p, s, color, rot = [0, 0, 0], line = 4 }) => {
  const { size } = useThree();
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const edges = useMemo(() => { const g = new LineSegmentsGeometry(); g.setPositions(new THREE.EdgesGeometry(geo).attributes.position.array as Float32Array); return g; }, [geo]);
  const ws = WSTYLE;
  const mat = useMemo(() => new LineMaterial({ color: new THREE.Color(worldInk()).getHex(), linewidth: inkW(line), resolution: new THREE.Vector2(size.width, size.height) }), [size, line, ws]);
  const seg = useMemo(() => new LineSegments2(edges, mat), [edges, mat]);
  return (
    <group position={p} rotation={rot} scale={s}>
      <mesh geometry={geo}><meshToonMaterial color={color} gradientMap={ramp} /></mesh>
      <primitive object={seg} />
    </group>
  );
};

// Tiled brick wall as one plane with canvas texture (grout lines in ink)
export const BrickWall: React.FC<{ p: [number, number, number]; rot?: [number, number, number]; s: [number, number]; a: string; b: string; repeat?: [number, number] }> = ({ p, rot = [0, 0, 0], s, a, b, repeat = [6, 10] }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
    for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { g.fillStyle = (r + k) % 2 ? a : b; g.fillRect(k * 128 + (r % 2) * 64, r * 64, 128, 64); }
    g.strokeStyle = INK; g.lineWidth = 5; for (let r = 0; r <= 4; r++) { g.beginPath(); g.moveTo(0, r * 64); g.lineTo(256, r * 64); g.stroke(); }
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const x = k * 128 + (r % 2) * 64; g.beginPath(); g.moveTo(x, r * 64); g.lineTo(x, r * 64 + 64); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [a, b, repeat]);
  return <mesh position={p} rotation={rot}><planeGeometry args={s} /><meshBasicMaterial map={tex} /></mesh>;
};

// Generic canvas-textured plane (text signs, charts, calendars); redrawn every frame
export const CanvasPlane: React.FC<{ p: [number, number, number]; s: [number, number]; rot?: [number, number, number]; px?: [number, number]; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; face?: boolean; frame?: string; additive?: boolean }> = ({ p, s, rot = [0, 0, 0], px = [512, 512], draw, face, frame, additive }) => {
  const { camera } = useThree();
  const { cv, tex } = useMemo(() => { const cv = document.createElement("canvas"); cv.width = px[0]; cv.height = px[1]; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; return { cv, tex }; }, []);
  draw(cv.getContext("2d")!, px[0], px[1]); tex.needsUpdate = true;
  const ref = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { if (face && ref.current) ref.current.quaternion.copy(camera.quaternion); });
  return (<group ref={ref} position={p} rotation={rot}>
    <mesh><planeGeometry args={s} /><meshBasicMaterial map={tex} transparent alphaTest={additive ? 0 : 0.02} blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} depthWrite={!additive} /></mesh>
    {frame ? <Box p={[0, 0, -0.03]} s={[s[0] + 0.12, s[1] + 0.12, 0.05]} color={frame} line={4} /> : null}
  </group>);
};

// Upright (yaw-only) billboard: never tilts with camera pitch, so feet stay on the floor
// v8: `aspect` (W/H, default 2/3) widens the canvas for horizontal stances (crawl / lie / dive) without changing the drawing scale.
// Puppet texture resolution multiplier. Default 1 keeps every 720x1280 comp pixel-identical; the 1080-px episode comps
// (Longform16x9 / Short9x16, src/style/episode.tsx) call setBillboardRes(1.5) so hero close-ups stay crisp.
let BILLBOARD_RES = 1;
export const setBillboardRes = (k: number) => { BILLBOARD_RES = k; };
export const Billboard: React.FC<{ p: [number, number, number]; h: number; draw: (c: CanvasRenderingContext2D, W: number, H: number) => void; aspect?: number }> = ({ p, h, draw, aspect }) => {
  const { camera } = useThree();
  const H = Math.round(960 * BILLBOARD_RES), W = aspect ? Math.round(H * aspect) : Math.round(640 * BILLBOARD_RES); // v6: sharper puppets for hero shots (layout is resolution-independent)
  const { cv, tex } = useMemo(() => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; return { cv, tex }; }, [W, H]);
  draw(cv.getContext("2d")!, W, H); tex.needsUpdate = true;
  const ref = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { if (ref.current) ref.current.rotation.y = Math.atan2(camera.position.x - p[0], camera.position.z - p[2]); });
  return <group ref={ref} position={[p[0], p[1] + h * 0.483, p[2]]}><mesh><planeGeometry args={[h * W / H, h]} /><meshBasicMaterial map={tex} transparent alphaTest={0.02} /></mesh></group>;
};

// soft contact shadow on the floor
export const Shadow: React.FC<{ p: [number, number, number]; r: number; o?: number }> = ({ p, r, o = 0.45 }) => {
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const rg = g.createRadialGradient(64, 64, 4, 64, 64, 62); rg.addColorStop(0, `rgba(0,0,0,${o})`); rg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t; }, [o]);
  return <mesh position={[p[0], p[1] + 0.02, p[2]]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[r * 2, r * 1.2]} /><meshBasicMaterial map={tex} transparent depthWrite={false} /></mesh>;
};

export const Ball: React.FC<{ p: [number, number, number]; r: number; color: string; s?: [number, number, number]; ink?: number }> = ({ p, r, color, s = [1, 1, 1], ink = 0.07 }) => (
  <group position={p} scale={s}>
    <mesh><sphereGeometry args={[r, 20, 16]} /><meshToonMaterial color={color} gradientMap={ramp} /></mesh>
    {ink > 0 || WSTYLE !== "v9" ? <mesh><sphereGeometry args={[r + ink * (WSTYLE === "v9" ? 1.25 : 1), 20, 16]} /><meshBasicMaterial color={worldInk()} side={THREE.BackSide} /></mesh> : null}
  </group>
);
export const Cyl: React.FC<{ p: [number, number, number]; rt: number; rb?: number; h: number; color: string; line?: number; rot?: [number, number, number] }> = ({ p, rt, rb, h, color, line = 3, rot = [0, 0, 0] }) => {
  const { size } = useThree();
  const geo = useMemo(() => new THREE.CylinderGeometry(rt, rb ?? rt, h, 20), [rt, rb, h]);
  const edges = useMemo(() => { const g = new LineSegmentsGeometry(); g.setPositions(new THREE.EdgesGeometry(geo, 35).attributes.position.array as Float32Array); return g; }, [geo]);
  const ws = WSTYLE;
  const mat = useMemo(() => new LineMaterial({ color: new THREE.Color(worldInk()).getHex(), linewidth: inkW(line), resolution: new THREE.Vector2(size.width, size.height) }), [size, line, ws]);
  const seg = useMemo(() => new LineSegments2(edges, mat), [edges, mat]);
  return <group position={p} rotation={rot}><mesh geometry={geo}><meshToonMaterial color={color} gradientMap={ramp} /></mesh><primitive object={seg} /></group>;
};

type Kind = "brick" | "wood" | "plain" | "plank" | "tile" | "carpet" | "marble";
const texCache = new Map<string, THREE.CanvasTexture>();
export function patternTex(kind: Kind, a: string, b: string, rep: [number, number]) {
  const key = [kind, a, b, rep.join(",")].join("|"); const hit = texCache.get(key); if (hit) return hit;
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.strokeStyle = INK; g.lineWidth = 5;
  if (kind === "brick") { for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { g.fillStyle = (r + k) % 2 ? a : b; g.fillRect(k * 128 + (r % 2) * 64, r * 64, 128, 64); } for (let r = 0; r <= 4; r++) { g.beginPath(); g.moveTo(0, r * 64); g.lineTo(256, r * 64); g.stroke(); } for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const x = k * 128 + (r % 2) * 64; g.beginPath(); g.moveTo(x, r * 64); g.lineTo(x, r * 64 + 64); g.stroke(); } }
  if (kind === "wood") { for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? a : b; g.fillRect(k * 64, 0, 64, 256); g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 3; for (let y = 10; y < 256; y += 34) { g.beginPath(); g.moveTo(k * 64 + 8, y + (k * 7) % 11); g.bezierCurveTo(k * 64 + 24, y - 8, k * 64 + 40, y + 10, k * 64 + 58, y); g.stroke(); } g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, 256); g.stroke(); } }
  if (kind === "plank") { for (let r = 0; r < 4; r++) { g.fillStyle = r % 2 ? a : b; g.fillRect(0, r * 64, 256, 64); g.strokeStyle = "rgba(0,0,0,.16)"; g.lineWidth = 3; for (let x = 8; x < 256; x += 46) { g.beginPath(); g.moveTo(x, r * 64 + 14); g.bezierCurveTo(x + 14, r * 64 + 8, x + 24, r * 64 + 26, x + 38, r * 64 + 20); g.stroke(); } g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(0, r * 64); g.lineTo(256, r * 64); g.stroke(); g.beginPath(); const x = (r * 90) % 256; g.moveTo(x, r * 64); g.lineTo(x, r * 64 + 64); g.stroke(); } }
  if (kind === "tile" || kind === "marble") { g.fillStyle = b; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); g.strokeStyle = kind === "marble" ? "rgba(0,0,0,.35)" : INK; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke(); }
  if (kind === "carpet") { g.fillStyle = b; for (let y = 0; y < 256; y += 64) for (let x = 0; x < 256; x += 64) if (((x + y) / 64) % 2 === 0) g.fillRect(x, y, 64, 64); g.strokeStyle = "rgba(0,0,30,.35)"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texCache.set(key, t); return t;
}
// Textured plane, repeat computed from world size (unit = world units per texture tile)
export const Surface: React.FC<{ p: [number, number, number]; s: [number, number]; rot?: [number, number, number]; kind: Kind; a: string; b: string; unit?: number }> = ({ p, s, rot = [0, 0, 0], kind, a, b, unit = 1.6 }) => {
  const tex = patternTex(kind, a, b, [s[0] / unit, s[1] / unit]);
  return <mesh position={p} rotation={rot}><planeGeometry args={s} /><meshBasicMaterial map={tex} /></mesh>;
};

/* =====================================================================================================
   v9 TOON INK OUTLINES for any geometry (vehicles, mechanical parts, furniture, props)
   - hullMaterial(): screen-space inverted hull (back faces pushed out along the normal by a constant PIXEL width,
     so the silhouette line has the same weight near and far, matching LineMaterial edge widths).
   - <ToonMesh geo color/>: toon-shaded mesh + silhouette hull + crease edges (EdgesGeometry, angle threshold `crease`).
   - <RBox/>: rounded box (car bodies, cabs, phones, seats) with hull + optional crease lines.
   - <InkGroup>: automatic pass. Every opaque lit mesh inside it (raw <mesh> with meshToon/Standard/Lambert/Phong material)
     gets a hull + crease edges added once (userData.inked). Basic/transparent/additive meshes (glass, glows, canvases) are skipped,
     as is anything with userData.noInk. Meshes made by Box/Cyl/Ball/ToonMesh are already inked and are skipped too.
   ===================================================================================================== */
export const TOON_RAMP = ramp;
const hullCache = new Map<string, THREE.ShaderMaterial>();
export function hullMaterial(color: string, px: number, res: [number, number]) {
  const key = `${color}|${px.toFixed(2)}|${res.join("x")}`; const hit = hullCache.get(key); if (hit) return hit;
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uWidth: { value: px }, uRes: { value: new THREE.Vector2(res[0], res[1]) } },
    vertexShader: `uniform float uWidth; uniform vec2 uRes;
      void main() {
        vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vec3 n = normalize(normalMatrix * normal);
        vec2 d = (projectionMatrix * vec4(n, 0.0)).xy; float L = length(d); if (L > 1e-5) d /= L;
        clip.xy += d * uWidth * 2.0 / uRes * clip.w;
        gl_Position = clip;
      }`,
    fragmentShader: `uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
  });
  hullCache.set(key, m); return m;
}
const edgeCache = new Map<string, Float32Array>();
const edgePositions = (geo: THREE.BufferGeometry, crease: number) => { const key = geo.uuid + "|" + crease; let a = edgeCache.get(key); if (!a) { a = new THREE.EdgesGeometry(geo, crease).attributes.position.array as Float32Array; edgeCache.set(key, a); } return a; };
const lineMatCache = new Map<string, LineMaterial>();
const lineMat = (color: string, px: number, res: [number, number]) => { const key = `${color}|${px}|${res.join("x")}`; let m = lineMatCache.get(key); if (!m) { m = new LineMaterial({ color: new THREE.Color(color).getHex(), linewidth: px, resolution: new THREE.Vector2(res[0], res[1]) }); lineMatCache.set(key, m); } return m; };
// crease-edge line object for a geometry (shared material per colour/width)
export function inkEdges(geo: THREE.BufferGeometry, crease: number, px: number, res: [number, number], color = worldInk()) {
  const g = new LineSegmentsGeometry(); g.setPositions(edgePositions(geo, crease)); const seg = new LineSegments2(g, lineMat(color, px, res)); seg.userData.inked = true; return seg;
}
type MatKind = "toon" | "standard";
export const ToonMesh: React.FC<{ geo: THREE.BufferGeometry; color: string; p?: V3t; rot?: V3t; s?: number | V3t; line?: number; hull?: number; crease?: number; metal?: number; rough?: number; emissive?: string; ei?: number; kind?: MatKind; noHull?: boolean; ink?: string }> = ({ geo, color, p = [0, 0, 0], rot = [0, 0, 0], s = 1, line = 3, hull, crease = 40, metal = 0.6, rough = 0.35, emissive, ei = 0.6, kind = "toon", noHull, ink }) => {
  const { size } = useThree(); const res: [number, number] = [size.width, size.height]; const col = ink ?? worldInk(), ws = WSTYLE;
  const seg = useMemo(() => (crease > 0 ? inkEdges(geo, crease, inkW(line), res, col) : null), [geo, crease, line, size.width, size.height, col, ws]);
  const hm = hullMaterial(col, inkW(hull ?? line) * 0.5, res);
  return (<group position={p} rotation={rot} scale={typeof s === "number" ? [s, s, s] : s}>
    <mesh geometry={geo} userData={{ inked: true }}>{kind === "standard" ? <meshStandardMaterial color={color} metalness={metal} roughness={rough} emissive={emissive ?? "#000000"} emissiveIntensity={emissive ? ei : 0} /> : <meshToonMaterial color={color} gradientMap={ramp} emissive={emissive ?? "#000000"} emissiveIntensity={emissive ? ei : 0} />}</mesh>
    {noHull ? null : <mesh geometry={geo} material={hm} userData={{ inked: true }} />}
    {seg ? <primitive object={seg} /> : null}
  </group>);
};
type V3t = [number, number, number];
const rboxCache = new Map<string, THREE.BufferGeometry>();
export const rboxGeo = (w: number, h: number, d: number, r: number, seg = 3) => { const key = [w, h, d, r, seg].map((v) => v.toFixed(3)).join(","); let g = rboxCache.get(key); if (!g) { g = new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)); rboxCache.set(key, g); } return g; };
// rounded box: s = [w, h, d], r = corner radius. crease 0 = silhouette only (soft car-body look); 25 = also the flat-face borders
export const RBox: React.FC<{ p: V3t; s: V3t; r?: number; color: string; rot?: V3t; line?: number; crease?: number; kind?: MatKind; metal?: number; rough?: number; emissive?: string; ei?: number }> = ({ p, s, r = 0.08, color, rot, line = 3, crease = 0, kind, metal, rough, emissive, ei }) => (
  <ToonMesh geo={rboxGeo(s[0], s[1], s[2], r)} color={color} p={p} rot={rot} line={line} crease={crease} kind={kind} metal={metal} rough={rough} emissive={emissive} ei={ei} />
);
// automatic ink pass over raw meshes (see header). line = crease-edge px, hull = silhouette px, crease = edge angle (deg)
export const InkGroup: React.FC<{ children: React.ReactNode; line?: number; hull?: number; crease?: number; p?: V3t; rot?: V3t; s?: number }> = ({ children, line = 3, hull, crease = 40, p, rot, s }) => {
  const ref = React.useRef<THREE.Group>(null); const { size } = useThree();
  React.useLayoutEffect(() => {
    const g = ref.current; if (!g) return; const res: [number, number] = [size.width, size.height], col = worldInk(), add: [THREE.Mesh, THREE.Object3D[]][] = [];
    g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.inked || m.userData.noInk) return; let skip = false; o.traverseAncestors((a) => { if (a.userData.inked || a.userData.noInk) skip = true; }); if (skip) return;
      const mat = m.material as THREE.Material & { transparent?: boolean; blending?: number }; if (Array.isArray(m.material) || !mat || mat.transparent || mat.blending === THREE.AdditiveBlending) return;
      if (!((mat as THREE.MeshToonMaterial).isMeshToonMaterial || (mat as THREE.MeshStandardMaterial).isMeshStandardMaterial || (mat as THREE.MeshLambertMaterial).isMeshLambertMaterial || (mat as THREE.MeshPhongMaterial).isMeshPhongMaterial)) return;
      if (m.parent && m.parent.children.some((sib) => (sib as LineSegments2).isLineSegments2)) { m.userData.inked = true; return; } // a Box/Cyl body: already outlined
      const hullM = new THREE.Mesh(m.geometry, hullMaterial(col, inkW(hull ?? line) * 0.5, res)); hullM.userData.inked = true;
      add.push([m, crease > 0 ? [hullM, inkEdges(m.geometry, crease, inkW(line), res, col)] : [hullM]]); });
    for (const [m, objs] of add) { m.userData.inked = true; for (const o of objs) m.add(o); }
  });
  return <group ref={ref} position={p} rotation={rot} scale={s}>{children}</group>;
};
