// A live cel card: one canvas redrawn per frame as a pure function of t, on a camera-facing plane in the 3D world.
// Used by fx3 (effects) and animals3 (acting animals). Units inside draw(): metres x `ppm`, origin set by the caller.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { V3 } from "./runtime";
export type Draw3 = (c: CanvasRenderingContext2D, W: number, H: number) => void;
/** p = anchor point; (ax, ay) = where the anchor sits in the card (0..1 from left / bottom). flat = lies on the ground */
export const CelCard: React.FC<{ p: V3; w: number; h: number; draw: Draw3; ppm?: number; ax?: number; ay?: number; tint?: string; order?: number; flat?: boolean; add?: boolean; roll?: number; opacity?: number; fixed?: boolean; depth?: boolean }> = ({ p, w, h, draw, ppm = 190, ax = 0.5, ay = 0, tint = "#ffffff", order = 11, flat, add, roll = 0, opacity = 1, fixed, depth = true }) => {
  const g = useRef<THREE.Group>(null), W = Math.max(8, Math.min(1400, Math.round(w * ppm))), H = Math.max(8, Math.min(1400, Math.round(h * ppm)));
  const [cv, tex] = useMemo(() => { const c = document.createElement("canvas"); c.width = W; c.height = H; const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; return [c, x] as const; }, [W, H]);
  const c = cv.getContext("2d")!; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.save(); c.lineCap = c.lineJoin = "round"; draw(c, W, H); c.restore(); tex.needsUpdate = true;
  useFrame(({ camera }) => { if (!flat && !fixed) g.current?.rotation.set(0, Math.atan2(camera.position.x - p[0], camera.position.z - p[2]), roll); });
  return <group ref={g} position={p} rotation={flat ? [-Math.PI / 2, 0, roll] : [0, 0, roll]}><mesh position={flat ? [0, 0, 0.018] : [(0.5 - ax) * w, (0.5 - ay) * h, 0]} renderOrder={order}><planeGeometry args={[w, h]} />
    <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} depthTest={depth} side={THREE.DoubleSide} color={tint} toneMapped={false} fog={false} blending={add ? THREE.AdditiveBlending : THREE.NormalBlending} polygonOffset={!!flat} polygonOffsetFactor={-6} /></mesh></group>; };
