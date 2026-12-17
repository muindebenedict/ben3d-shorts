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
// camera eased between two keys over the shot (flat tangents both ends), optional hand-held drift off
export const ShotCamera: React.FC<{ a: CamKey; b: CamKey; u: number }> = ({ a, b, u }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const e = easeInOutCubic(u), L = (i: number, p: V3, q: V3) => lerp(p[i], q[i], e);
    camera.position.set(L(0, a.pos, b.pos), L(1, a.pos, b.pos), L(2, a.pos, b.pos));
    camera.fov = lerp(a.fov, b.fov, e); camera.near = 0.1; camera.far = 400; camera.updateProjectionMatrix();
    camera.lookAt(L(0, a.look, b.look), L(1, a.look, b.look), L(2, a.look, b.look)); camera.updateMatrixWorld();
  });
  return null;
};
// pure-math projection of a world point to screen px (HTML/SVG VFX use it; no WebGL)
export const projectPoint = (a: CamKey, b: CamKey, u: number, w: number, h: number, p: V3) => {
  const e = easeInOutCubic(u), L = (i: number, x: V3, y: V3) => lerp(x[i], y[i], e);
  const cam = new THREE.PerspectiveCamera(lerp(a.fov, b.fov, e), w / h, 0.1, 400);
  cam.position.set(L(0, a.pos, b.pos), L(1, a.pos, b.pos), L(2, a.pos, b.pos)); cam.lookAt(L(0, a.look, b.look), L(1, a.look, b.look), L(2, a.look, b.look)); cam.updateMatrixWorld();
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
  const light = useMemo(() => { const l = new THREE.DirectionalLight(WORLD.sun, 2.1 * intensity); return l; }, [intensity]);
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
    <hemisphereLight args={[interior ? "#FFE9CC" : "#D9E8EE", interior ? "#8A6A4E" : "#C4A27A", interior ? 1.0 : 1.18]} />
    <ambientLight intensity={interior ? 0.45 : 0.35} color="#FFF4E2" />
  </>);
};
export const Haze: React.FC<{ near?: number; far?: number; color?: string }> = ({ near = 18, far = 95, color = WORLD.haze }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => { scene.fog = new THREE.Fog(color, near, far); return () => { scene.fog = null; }; }, [scene, near, far, color]);
  return null;
};
