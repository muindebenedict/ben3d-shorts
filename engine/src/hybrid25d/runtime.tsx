// Hybrid25D v1 runtime: one software render per Remotion frame, shot camera, sky dome, warm daylight, aerial haze.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender } from "remotion";
import { WORLD } from "./palette";
import { easeInOutCubic, lerp } from "./motion";
import { breath, drift } from "./acting3";
import { STYLE } from "./style";

/* Own copy of the render-once pattern (keeps the two engines independent): put it LAST inside
   <ThreeCanvas frameloop="never">. One render on the next animation frame, held with delayRender. */
export const RenderOnce: React.FC<{ f: number; onDone?: (picture: HTMLCanvasElement) => void }> = ({ f, onDone }) => {
  const advance = useThree((s) => s.advance), size = useThree((s) => s.size), gl = useThree((s) => s.gl);
  useLayoutEffect(() => {
    const h = delayRender(`H25 render ${f}`);
    const id = requestAnimationFrame(() => {
      const bake = !!STYLE.hands && gl.shadowMap.needsUpdate; advance(performance.now());
      if (bake) console.log(`[h25 shadow] frame ${f} ${gl.shadowMap.needsUpdate ? "MISSED" : "ok"}`); // the cloud film log is searched for MISSED
      onDone?.(gl.domElement); continueRender(h); });
    return () => { cancelAnimationFrame(id); continueRender(h); };
  }, [f, advance, size.width, size.height]);
  return null;
};

export type V3 = [number, number, number];
// roll: dutch angle in radians (+ = clockwise on screen). Optional, so every v1 track is unchanged.
export type CamKey = { pos: V3; look: V3; fov: number; roll?: number };
// camera track: a -> (optional timed keys) -> b over the shot. Each segment has its own ease ("linear" segments track a
// subject at constant speed; "inout" = flat tangents). camAt is pure, so the 3D camera and the SVG overlays agree exactly.
// v2 eases: "snap" (punch-in / whip: 85 % of the move in the first third), "overshoot" (lands 4 % past, settles back).
export type Ease = "inout" | "linear" | "out" | "in" | "snap" | "overshoot";
// v2 shake layers (deterministic, summed): "handheld" = slow 2-axis drift + tiny roll for the whole window; "impact" = a
// sharp hit at t0 that decays (exp) within ~0.35 s. amp in metres of camera translation (look shifts with it).
// "living" = a held camera that breathes: uneven slow drift, a share of the picture (amp 0.005 = 0.5 % of its height), the same at any distance.
export type CamShake = { kind: "handheld" | "impact" | "living"; t0?: number; t1?: number; amp?: number; freq?: number; seed?: number };
export type CamTrack = { a: CamKey; b: CamKey; ease?: Ease; keys?: { t: number; k: CamKey; ease?: Ease }[]; shake?: CamShake[];
  // camera flow (flow3.ts), all optional:
  smear?: { t0: number; t1: number; k: number }[]; // motion blur windows (k = share of the frame time the shutter is open)
  rest?: [number, number];                         // the calm part of the shot (s): the shadow box is fitted to it, not to the swift frames
  steady?: boolean };                              // long follow shot: one larger shadow box instead of one that travels
const easeBy = (e: Ease, r: number) => (e === "linear" ? r : e === "out" ? 1 - (1 - r) * (1 - r) : e === "in" ? r * r
  : e === "snap" ? 1 - Math.pow(1 - r, 5) : e === "overshoot" ? (() => { const s = 1.7, q = r - 1; return 1 + (s + 1) * q * q * q + s * q * q; })() : easeInOutCubic(r));
const hsh = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// smooth value noise from summed sines with hashed phases (no frame-to-frame jitter, deterministic)
const wob = (t: number, seed: number, f: number) => Math.sin(2 * Math.PI * f * t + 6.28 * hsh(seed)) * 0.6 + Math.sin(2 * Math.PI * f * 1.73 * t + 6.28 * hsh(seed + 1.3)) * 0.4;
export const shakeAt = (sh: CamShake[] | undefined, t: number): { d: V3; roll: number } => {
  const d: V3 = [0, 0, 0]; let roll = 0; if (!sh) return { d, roll };
  for (const s of sh) { if (s.kind === "living") continue; const seed = s.seed ?? 1, t0 = s.t0 ?? 0;
    if (s.kind === "handheld") { if (t < t0 || (s.t1 !== undefined && t > s.t1)) continue; const A = s.amp ?? 0.012, f = s.freq ?? 0.7;
      d[0] += A * wob(t, seed, f); d[1] += A * 0.7 * wob(t, seed + 5, f * 1.21); roll += A * 0.9 * wob(t, seed + 9, f * 0.8); }
    else { const u = t - t0; if (u < 0 || u > 0.6) continue; const A = (s.amp ?? 0.05) * Math.exp(-u * 9), f = s.freq ?? 17;
      d[0] += A * Math.sin(2 * Math.PI * f * u + 1.1); d[1] += A * 0.8 * Math.sin(2 * Math.PI * f * 1.31 * u); roll += A * 0.6 * Math.sin(2 * Math.PI * f * 0.77 * u + 0.4); } }
  return { d, roll };
};
/** the body moves a little, the hands correct late: position and aim drift on their own, across and up the picture */
const live = (k: CamKey, t: number, s: CamShake) => { const v = [k.look[0] - k.pos[0], k.look[1] - k.pos[1], k.look[2] - k.pos[2]], D = Math.hypot(v[0], v[1], v[2]) || 1, A = (s.amp ?? 0.005) * 2 * D * Math.tan((k.fov * Math.PI) / 360), sd = (s.seed ?? 1) * 3.7, h = Math.hypot(v[0], v[2]) || 1e-3, r = [-v[2] / h, 0, v[0] / h] as V3;
  const px = A * 1.5 * drift(t, sd, 1.9), py = A * (0.8 * drift(t, sd + 3, 1.5) + 0.35 * (breath(t, sd + 5) - 0.5)), ax = A * (0.35 * drift(t - 0.12, sd, 1.9) + 0.6 * drift(t, sd + 9, 0.9)), ay = A * (0.3 * drift(t - 0.12, sd + 3, 1.5) + 0.5 * drift(t, sd + 13, 1.1));
  k.pos = [k.pos[0] + r[0] * px, k.pos[1] + py, k.pos[2] + r[2] * px]; k.look = [k.look[0] + r[0] * ax, k.look[1] + ay, k.look[2] + r[2] * ax]; k.roll = (k.roll ?? 0) + 0.28 * (s.amp ?? 0.005) * drift(t, sd + 17, 2.3); };
export const camAt = (c: CamTrack, t: number, dur: number): CamKey => {
  const ks = [{ t: 0, k: c.a, ease: c.ease }, ...(c.keys ?? []), { t: dur, k: c.b, ease: undefined }];
  let i = 0; for (let j = 0; j < ks.length - 1; j++) if (t >= ks[j].t) i = j;
  const A = ks[i], B = ks[i + 1], r = Math.max(0, Math.min(1, (t - A.t) / Math.max(1e-3, B.t - A.t))), e = easeBy(A.ease ?? "inout", r);
  const L = (p: V3, q: V3): V3 => [lerp(p[0], q[0], e), lerp(p[1], q[1], e), lerp(p[2], q[2], e)];
  const out: CamKey = { pos: L(A.k.pos, B.k.pos), look: L(A.k.look, B.k.look), fov: lerp(A.k.fov, B.k.fov, e) };
  const roll = lerp(A.k.roll ?? 0, B.k.roll ?? 0, e), sh = shakeAt(c.shake, t);
  if (c.shake) { out.pos = [out.pos[0] + sh.d[0], out.pos[1] + sh.d[1], out.pos[2] + sh.d[2]]; out.look = [out.look[0] + sh.d[0], out.look[1] + sh.d[1], out.look[2] + sh.d[2]]; }
  if (roll || sh.roll) out.roll = roll + sh.roll;
  const lv = c.shake?.find((s) => s.kind === "living"); if (lv) live(out, t, lv);
  return out;
};
export const orient = (cam: THREE.PerspectiveCamera, k: CamKey) => { cam.position.set(...k.pos); cam.up.set(0, 1, 0); cam.lookAt(...k.look); if (k.roll) cam.rotateZ(-k.roll); cam.updateMatrixWorld(); };
export const ShotCamera: React.FC<{ k: CamKey }> = ({ k }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.fov = k.fov; camera.near = 0.1; camera.far = 400; camera.updateProjectionMatrix(); orient(camera, k);
  });
  return null;
};
// pure-math projection of a world point to screen px (HTML/SVG VFX use it; no WebGL)
export const projectPoint = (k: CamKey, w: number, h: number, p: V3) => {
  const cam = new THREE.PerspectiveCamera(k.fov, w / h, 0.1, 400);
  orient(cam, k);
  const v = new THREE.Vector3(...p).project(cam);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1 };
};

const SKY = new Map<string, THREE.CanvasTexture>();
const skyTex = (cols: readonly string[] = WORLD.sky) => { const key = cols.join(","), hit = SKY.get(key); if (hit) return hit;
  const cv = document.createElement("canvas"); cv.width = 4; cv.height = 512; const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, cols[0]); g.addColorStop(0.55, cols[1]); g.addColorStop(0.75, cols[2]); g.addColorStop(1, cols[2]);
  c.fillStyle = g; c.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; SKY.set(key, t); return t; };
// drawn LAST in the opaque pass (renderOrder 100, depth-tested): it only shades pixels the set left uncovered (no full-screen overdraw)
export const SkyDome: React.FC<{ r?: number; colors?: readonly string[] }> = ({ r = 180, colors }) => (
  <mesh renderOrder={100}><sphereGeometry args={[r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2 + 0.25]} /><meshBasicMaterial map={skyTex(colors)} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
);
// sun direction (towards the light). Shadows fall along -SUN on the ground.
export const SUN = new THREE.Vector3(-0.55, 0.78, 0.3).normalize();
/** a band may bring its own sun direction (towards the light); without one the v1 direction is restored */
export const setSun = (d?: V3) => { if (d) SUN.set(...d).normalize(); else SUN.set(-0.55, 0.78, 0.3).normalize(); };
export const sunShadowDir = (): [number, number] => [-SUN.x / SUN.y, -SUN.z / SUN.y]; // ground offset per metre of height
// "crisp" (opt-in, toy look): one static 4096 map fitted to the shot, re-baked on a cut or when the camera leaves the cell,
// read with a cheap 4-tap bilinear compare (three's PCF costs 17 taps on a software rasteriser). Decals stay on as contact AO.
export type ShadowMode = "decal" | "baked" | "crisp";
/** <ThreeCanvas shadows={keepShadows(mode)}>: the canvas sets the shadow switch again on every frame. Without this prop it switched the shadows OFF each time and only
 *  a new light box (Daylight below) switched them on again: a shot could keep the map of the shot before it, or have no shadows, in one of the two render tabs, so
 *  the shade flickered on every other frame. New videos only (STYLE.hands): finished films keep their pixels. */
export const keepShadows = (mode: ShadowMode) => (STYLE.hands && mode !== "decal" ? { enabled: true, autoUpdate: false, type: mode === "crisp" ? THREE.BasicShadowMap : THREE.PCFShadowMap } : undefined);
const patchShadow = () => { const k = "shadowmap_pars_fragment", a = "#else // no percentage-closer filtering:"; let s = THREE.ShaderChunk[k]; if (s.includes("h25 crisp")) return;
  const i = s.indexOf(a), j = s.indexOf("#endif", i); if (i < 0) return;
  s = s.slice(0, i) + `#else // h25 crisp: 4-tap bilinear (only BasicShadowMap reaches this branch)
			vec2 hp = shadowCoord.xy * shadowMapSize - 0.5, hf = fract( hp ), hb = ( floor( hp ) + 0.5 ) / shadowMapSize, hx = 1.0 / shadowMapSize;
			shadow = mix( mix( texture2DCompare( shadowMap, hb, shadowCoord.z ), texture2DCompare( shadowMap, hb + vec2( hx.x, 0.0 ), shadowCoord.z ), hf.x ),
				mix( texture2DCompare( shadowMap, hb + vec2( 0.0, hx.y ), shadowCoord.z ), texture2DCompare( shadowMap, hb + hx, shadowCoord.z ), hf.x ), hf.y );
		` + s.slice(j); THREE.ShaderChunk[k] = s; };
const boxOf = (view: V3, look: V3, fov: number, interior?: boolean, more = 0) => { const reach = (Math.hypot(view[0] - look[0], view[1] - look[1], view[2] - look[2]) + 2.5) * Math.tan((fov * Math.PI) / 360) * 1.78 + 2 + more; return interior ? [5, 7, 9, 11].find((v) => v >= reach) ?? 13 : 13; };
/** one shadow box for a whole shot (new videos): the box used to follow the camera, so the shade could jump once in the middle of a shot. undefined = the camera travels too far, the box follows it */
export const shotBox = (c: CamTrack, t0: number, t1: number, set: { bounds?: number; center?: V3; interior?: boolean }, fit?: number): { bounds: number; center: V3 } | undefined => {
  const r0 = Math.max(t0, c.rest?.[0] ?? t0), r1 = Math.max(r0, Math.min(t1, c.rest?.[1] ?? t1)), ks = Array.from({ length: 33 }, (_, i) => camAt(c, r0 + ((r1 - r0) * i) / 32, t1)), lo = [0, 1, 2].map((a) => Math.min(...ks.map((k) => k.look[a]))), hi = [0, 1, 2].map((a) => Math.max(...ks.map((k) => k.look[a]))), T = Math.max(...hi.map((h, a) => h - lo[a]));
  if (T > (c.steady ? 18 : set.interior ? 9 : 5)) return undefined;
  const b0 = set.bounds ?? 16, more = T > 0.6 ? T / 2 : 0, bounds = Math.min(b0, c.steady && T > 9 ? 13 + (T - 9) / 2 : fit ? fit + (T > 0.4 * fit ? T / 2 : 0) : Math.max(...ks.map((k) => boxOf(k.pos, k.look, k.fov, set.interior, more)))), q = bounds > 11 ? 5 : bounds * 0.36, m = lo.map((l, a) => (l + hi[a]) / 2), cell = (v: number) => Math.round(v / q) * q;
  return { bounds, center: [cell(m[0]), cell(m[1]), bounds > 11 ? (set.center ?? [0, 0, 0])[2] - 2 : cell(m[2]) - 0.8] };
};
// v2: optional band colours (lighting.ts); every default is the v1 value
export type LightCols = { sun?: string; sunI?: number; hemiSky?: string; hemiGround?: string; hemiI?: number; amb?: string; ambI?: number };
export const Daylight: React.FC<{ mode: ShadowMode; shotId: string; bounds?: number; center?: V3; intensity?: number; interior?: boolean; cols?: LightCols; look?: V3; view?: { pos: V3; fov: number }; fit?: number; box?: { bounds: number; center: V3 } }> = ({ mode, shotId, bounds: bounds0 = 16, center: center0 = [0, 0, 0], intensity = 1, interior, cols = {}, look, view, fit, box }) => {
  const crisp = mode === "crisp", reach = view && look ? (Math.hypot(view.pos[0] - look[0], view.pos[1] - look[1], view.pos[2] - look[2]) + 2.5) * Math.tan((view.fov * Math.PI) / 360) * 1.78 + 2 : 13;
  const bounds = crisp && box ? box.bounds : crisp ? Math.min(bounds0, fit ? fit : interior ? [5, 7, 9, 11].find((v) => v >= reach) ?? 13 : 13) : bounds0, q = bounds > 11 ? 5 : bounds * 0.36, cell = (v: number) => Math.round(v / q) * q; // the map fits the shot: texels stay a few mm wide
  const center: V3 = crisp && box ? box.center : crisp && look ? [cell(look[0]), cell(look[1]), bounds > 11 ? center0[2] - 2 : cell(look[2]) - 0.8] : center0;
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene);
  const light = useMemo(() => { const l = new THREE.DirectionalLight(cols.sun ?? WORLD.sun, (cols.sunI ?? 2.3) * intensity); return l; }, [intensity, cols.sun, cols.sunI]);
  useLayoutEffect(() => {
    if (crisp) patchShadow();
    gl.shadowMap.enabled = mode !== "decal"; gl.shadowMap.type = crisp ? THREE.BasicShadowMap : THREE.PCFShadowMap; gl.shadowMap.autoUpdate = false;
    light.castShadow = mode !== "decal";
    const s = light.shadow; s.mapSize.set(crisp ? 4096 : 1024, crisp ? 4096 : 1024); s.bias = crisp ? -0.00022 : -0.0006; s.normalBias = crisp ? 0.012 : 0.02;
    const oc = s.camera as THREE.OrthographicCamera; oc.left = -bounds; oc.right = bounds; oc.top = bounds; oc.bottom = -bounds; oc.near = crisp ? 20 : 1; oc.far = crisp ? 85 : 120; oc.updateProjectionMatrix();
    light.position.set(center[0] + SUN.x * 50, center[1] + SUN.y * 50, center[2] + SUN.z * 50); light.target.position.set(...center);
    scene.add(light.target); light.target.updateMatrixWorld();
    return () => { scene.remove(light.target); };
  }, [gl, light, mode, bounds, center[0], center[1], center[2], scene, SUN.x, SUN.z]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => () => { if (STYLE.hands) { light.shadow.map?.dispose(); light.shadow.map = null; } }, [light]); // a new light brings its own map: free the old 128 MB
  useLayoutEffect(() => { if (mode !== "decal") gl.shadowMap.needsUpdate = true; }, [shotId, mode, gl, center[0], center[1], center[2], bounds]); // re-bake once per shot cut
  return (<>
    <primitive object={light} />
    <hemisphereLight args={[cols.hemiSky ?? (interior ? "#FFE9CC" : "#DCEBF2"), cols.hemiGround ?? (interior ? "#8A6A4E" : "#C9A57A"), cols.hemiI ?? (interior ? 1.0 : 1.2)]} />
    <ambientLight intensity={cols.ambI ?? (interior ? 0.45 : 0.35)} color={cols.amb ?? "#FFF4E2"} />
  </>);
};
export const Haze: React.FC<{ near?: number; far?: number; color?: string }> = ({ near = 18, far = 95, color = WORLD.haze }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => { scene.fog = new THREE.Fog(color, near, far); return () => { scene.fog = null; }; }, [scene, near, far, color]);
  return null;
};
