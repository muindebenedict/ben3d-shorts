// Hybrid25D v1 runtime: one software render per Remotion frame, shot camera, sky dome, warm daylight, aerial haze.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender } from "remotion";
import { WORLD } from "./palette";
import { easeInOutCubic, lerp } from "./motion";

/* Own copy of the render-once pattern (keeps the two engines independent): put it LAST inside
   <ThreeCanvas frameloop="never">. One render on the next animation frame, held with delayRender. */
export const RenderOnce: React.FC<{ f: number }> = ({ f }) => {
  const advance = useThree((s) => s.advance), size = useThree((s) => s.size);
  useLayoutEffect(() => {
    const h = delayRender(`H25 render ${f}`);
    const id = requestAnimationFrame(() => { advance(performance.now()); continueRender(h); });
    return () => { cancelAnimationFrame(id); continueRender(h); };
  }, [f, advance, size.width, size.height]);
  return null;
};

export type V3 = [number, number, number];
export type CamKey = { pos: V3; look: V3; fov: number };
// camera track: a -> (optional timed keys) -> b over the shot. Each segment has its own ease ("linear" segments track a
// subject at constant speed; "inout" = flat tangents). camAt is pure, so the 3D camera and the SVG overlays agree exactly.
export type Ease = "inout" | "linear" | "out" | "in";
export type CamTrack = { a: CamKey; b: CamKey; ease?: Ease; keys?: { t: number; k: CamKey; ease?: Ease }[] };
const easeBy = (e: Ease, r: number) => (e === "linear" ? r : e === "out" ? 1 - (1 - r) * (1 - r) : e === "in" ? r * r : easeInOutCubic(r));
export const camAt = (c: CamTrack, t: number, dur: number): CamKey => {
  const ks = [{ t: 0, k: c.a, ease: c.ease }, ...(c.keys ?? []), { t: dur, k: c.b, ease: undefined }];
  let i = 0; for (let j = 0; j < ks.length - 1; j++) if (t >= ks[j].t) i = j;
  const A = ks[i], B = ks[i + 1], r = Math.max(0, Math.min(1, (t - A.t) / Math.max(1e-3, B.t - A.t))), e = easeBy(A.ease ?? "inout", r);
  const L = (p: V3, q: V3): V3 => [lerp(p[0], q[0], e), lerp(p[1], q[1], e), lerp(p[2], q[2], e)];
  return { pos: L(A.k.pos, B.k.pos), look: L(A.k.look, B.k.look), fov: lerp(A.k.fov, B.k.fov, e) };
};
export const ShotCamera: React.FC<{ k: CamKey }> = ({ k }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...k.pos); camera.fov = k.fov; camera.near = 0.1; camera.far = 400; camera.updateProjectionMatrix();
    camera.lookAt(...k.look); camera.updateMatrixWorld();
  });
  return null;
};
// pure-math projection of a world point to screen px (HTML/SVG VFX use it; no WebGL)
export const projectPoint = (k: CamKey, w: number, h: number, p: V3) => {
  const cam = new THREE.PerspectiveCamera(k.fov, w / h, 0.1, 400);
  cam.position.set(...k.pos); cam.lookAt(...k.look); cam.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(cam);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1 };
};

const skyTex = (() => { let t: THREE.CanvasTexture | null = null; return () => {
  if (t) return t; const cv = document.createElement("canvas"); cv.width = 4; cv.height = 512; const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, WORLD.sky[0]); g.addColorStop(0.55, WORLD.sky[1]); g.addColorStop(0.75, WORLD.sky[2]); g.addColorStop(1, WORLD.sky[2]);
  c.fillStyle = g; c.fillRect(0, 0, 4, 512); t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
// drawn LAST in the opaque pass (renderOrder 100, depth-tested): it only shades pixels the set left uncovered (no full-screen overdraw)
export const SkyDome: React.FC<{ r?: number }> = ({ r = 180 }) => (
  <mesh renderOrder={100}><sphereGeometry args={[r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2 + 0.25]} /><meshBasicMaterial map={skyTex()} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
);
// sun direction (towards the light). Shadows fall along -SUN on the ground.
export const SUN = new THREE.Vector3(-0.55, 0.78, 0.3).normalize();
export const sunShadowDir = (): [number, number] => [-SUN.x / SUN.y, -SUN.z / SUN.y]; // ground offset per metre of height
export type ShadowMode = "decal" | "baked";
export const Daylight: React.FC<{ mode: ShadowMode; shotId: string; bounds?: number; center?: V3; intensity?: number; interior?: boolean }> = ({ mode, shotId, bounds = 16, center = [0, 0, 0], intensity = 1, interior }) => {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene);
  const light = useMemo(() => { const l = new THREE.DirectionalLight(WORLD.sun, 2.3 * intensity); return l; }, [intensity]);
  useLayoutEffect(() => {
    gl.shadowMap.enabled = mode === "baked"; gl.shadowMap.type = THREE.PCFShadowMap; gl.shadowMap.autoUpdate = false;
    light.castShadow = mode === "baked";
    const s = light.shadow; s.mapSize.set(1024, 1024); s.bias = -0.0006; s.normalBias = 0.02;
    const oc = s.camera as THREE.OrthographicCamera; oc.left = -bounds; oc.right = bounds; oc.top = bounds; oc.bottom = -bounds; oc.near = 1; oc.far = 120; oc.updateProjectionMatrix();
    light.position.set(center[0] + SUN.x * 50, center[1] + SUN.y * 50, center[2] + SUN.z * 50); light.target.position.set(...center);
    scene.add(light.target); light.target.updateMatrixWorld();
    return () => { scene.remove(light.target); };
  }, [gl, light, mode, bounds, center[0], center[1], center[2], scene]);
  useLayoutEffect(() => { if (mode === "baked") gl.shadowMap.needsUpdate = true; }, [shotId, mode, gl]); // re-bake once per shot cut
  return (<>
    <primitive object={light} />
    <hemisphereLight args={[interior ? "#FFE9CC" : "#DCEBF2", interior ? "#8A6A4E" : "#C9A57A", interior ? 1.0 : 1.2]} />
    <ambientLight intensity={interior ? 0.45 : 0.35} color="#FFF4E2" />
  </>);
};
export const Haze: React.FC<{ near?: number; far?: number; color?: string }> = ({ near = 18, far = 95, color = WORLD.haze }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => { scene.fog = new THREE.Fog(color, near, far); return () => { scene.fog = null; }; }, [scene, near, far, color]);
  return null;
};
