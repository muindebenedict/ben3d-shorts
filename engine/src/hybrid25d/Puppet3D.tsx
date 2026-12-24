// Flat 2D puppet inside the 3D world: offscreen high-DPI canvas -> CanvasTexture on ONE PlaneGeometry anchored at the feet
// (y = 0), Y-billboarded to the camera. The canvas is redrawn ONLY when the drawn state changes (holds cost ~0 CPU).
// Ground contact: a soft blob + a perspective silhouette shadow that reuses the same texture (one extra quad, no shadow map).
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { drawCharacter, Pose2D, CastDef, canvasOf } from "./rig2d";
import { FIG_PX, WORLD_FIG_H } from "./metrics";
import { sunShadowDir, V3 } from "./runtime";
import { fxLive } from "./face3";
import { INK } from "./palette";
import { CARD_PARS, cardFrag, cardKey, reachDepth, SLICES, withCard } from "./look2/card2";
import type { Card2 } from "./look2/card2";
import { groundMat, setGround } from "./look2/ground2";

export type CutoutMode = "a2c" | "alphaTest" | "blend";
const round = (_k: string, v: unknown) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v);
export const poseKey = (cast: string, p: Pose2D) => {
  const anim = p.face.sparkle > 0 || (p.prop?.pour ?? 0) < -0.25 || (p.sneakerGlow ?? 0) > 0 ? Math.round(p.t * 30) : fxLive(p.face.fx) || p.onHead?.includes("spider") ? Math.round(p.t * 15) : 0;
  return cast + JSON.stringify({ ...p, t: anim }, round);
};
export const REDRAWS = { n: 0 }; // perf counter (benchmarks)
const UID = new WeakMap<object, number>(); let uidN = 0;
const uidOf = (d: object) => { let u = UID.get(d); if (u === undefined) { u = ++uidN; UID.set(d, u); } return u; };

const FLAT = new THREE.PlaneGeometry(1, 1); FLAT.rotateX(-Math.PI / 2); // look v2 ground shadow
let blobTex: THREE.CanvasTexture | null = null;
const blob = () => { if (blobTex) return blobTex; const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); // dark, crisp contact core that anchors the feet; soft only at the very rim
  g.addColorStop(0, "rgba(30,19,11,0.95)"); g.addColorStop(0.45, "rgba(30,19,11,0.86)"); g.addColorStop(0.72, "rgba(30,19,11,0.38)"); g.addColorStop(1, "rgba(30,19,11,0)");
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  blobTex = new THREE.CanvasTexture(cv); return blobTex; };

const silVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const silFrag = `uniform sampler2D map; uniform float opacity; uniform float footV; uniform vec3 color; varying vec2 vUv;
void main(){ float a = texture2D(map, vUv).a; float fade = 1.0 - 0.5 * clamp((vUv.y - footV) / 0.9, 0.0, 1.0); a = smoothstep(0.32, 0.52, a); gl_FragColor = vec4(color, a * opacity * fade); }`;
// plane size per cast: same px -> metre scale for everyone; a cast with a tall hat just gets more canvas rows on top
export const planeOf = (def: CastDef) => { const { w, h, foot } = canvasOf(def), H = (h / FIG_PX) * WORLD_FIG_H; return { w, h, foot, H, W: (H * w) / h, footV: (h - foot) / h }; };

export const Puppet3D: React.FC<{ def: CastDef; pose: Pose2D; p: V3; dpr?: number; mode?: CutoutMode; shadow?: boolean; shadowOpacity?: number; tint?: string; renderOrder?: number; floor?: number; roll?: number; hide?: boolean; slope?: number; tilt?: number; pull?: number; plane?: number;
  /** look v2 only (look2/card2.ts): options of the flat card; slate = silhouette colour + strength; reach = this card is one arm that comes towards the camera (m), from = shoulder, to = hand (m from the middle of the card) */
  card?: Card2; slate?: { col: string; k: number }; reach?: { toward: number; from: number; to: number } }> =
  ({ def, pose, p, dpr = 1.5, mode = "blend", shadow = true, shadowOpacity = 0.54, tint = "#ffffff", renderOrder = 0, floor = 0, roll = 0, hide = false, slope = 0, tilt = 0, pull = 0, plane, card, slate, reach }) => { // tilt: a seated body lying along a slope (its contact blob stays under it, unlike a roll)
  const pl = planeOf(def), PLANE_H = pl.H, PLANE_W = pl.W, FOOT_V = pl.footV, cast = def.id + "#" + uidOf(def);
  const st = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = Math.round(pl.w * dpr); cv.height = Math.round(pl.h * dpr);
    // no mipmaps: the Stage picks dpr per shot so the texture is never minified more than ~1.6x, and a per-frame
    // mipmap rebuild of a 1.7-megapixel canvas is the single biggest software-GL cost of a moving puppet
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const geo = new THREE.PlaneGeometry(PLANE_W, PLANE_H, reach ? SLICES : 1, 1); geo.translate(0, PLANE_H / 2 - FOOT_V * PLANE_H, 0);
    const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3)); sgeo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)); sgeo.setIndex([0, 1, 2, 2, 1, 3]);
    const smat = new THREE.ShaderMaterial({ vertexShader: silVert, fragmentShader: silFrag, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
      uniforms: { map: { value: tex }, opacity: { value: shadowOpacity }, footV: { value: FOOT_V }, color: { value: new THREE.Color("#25180F") } } });
    return { cv, ctx: cv.getContext("2d")!, tex, geo, sgeo, smat, key: "" };
  }, [dpr, shadowOpacity, pl.w, pl.h, PLANE_W, PLANE_H, FOOT_V, !!reach]); // eslint-disable-line react-hooks/exhaustive-deps
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: st.tex, transparent: mode === "blend", alphaTest: mode === "alphaTest" ? 0.5 : mode === "a2c" ? 0.04 : 0.003,
    alphaToCoverage: mode === "a2c", depthWrite: mode !== "blend", side: THREE.DoubleSide, toneMapped: false, fog: false, color: new THREE.Color(tint) }), [st, mode, tint]);
  // pull: the flat figure is depth-tested as if it stood `pull` metres closer (same place and size on screen): hands lie over a steering wheel, legs over a seat
  useMemo(() => { if (!pull) return; mat.customProgramCacheKey = () => `h25pull${pull}`; mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>\n vec4 pq = projectionMatrix * (mvPosition + vec4(0.0, 0.0, ${pull.toFixed(3)}, 0.0)); gl_Position.z = (pq.z / pq.w) * gl_Position.w;`); }; }, [mat, pull]);
  // look v2: the cut-out edge and the silhouette tone live in the shader of the card, the capsule shadow in ground2.ts. Without `card` / `slate` nothing here runs
  const edge = !pose.only && !reach && (card?.edge ?? 0) > 0, v2 = edge || !!slate, u2 = useMemo(() => ({ l2Edge: { value: new THREE.Vector2() }, l2Hair: { value: new THREE.Vector2(2, 1) }, l2Ink: { value: new THREE.Color(INK) }, l2Slate: { value: new THREE.Vector4(0, 0, 0, 0) } }), []);
  useMemo(() => { if (!v2) return; const old = mat.onBeforeCompile, k0 = pull ? `h25pull${pull}` : ""; mat.customProgramCacheKey = () => `look2card${edge ? "e" : ""}${k0}`; mat.onBeforeCompile = (sh, r) => { if (pull) old.call(mat, sh, r); Object.assign(sh.uniforms, u2); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n${CARD_PARS}`).replace("#include <map_fragment>", cardFrag(edge)); }; mat.needsUpdate = true; }, [mat, pull, v2, edge, u2]);
  if (v2) { const e = card?.edge ?? 0; u2.l2Edge.value.set(e / pl.w, e / pl.h); u2.l2Hair.value.set((pl.h - pl.foot + 0.86 * FIG_PX * def.scale) / pl.h, card?.hairEdge ?? 0.55); u2.l2Ink.value.set(INK); if (slate) { const q = new THREE.Color(slate.col); u2.l2Slate.value.set(q.r, q.g, q.b, slate.k); } else u2.l2Slate.value.set(0, 0, 0, 0); }
  const capsule = card?.ground === "capsule" && shadow, gmat = useMemo(() => (capsule ? groundMat() : null), [capsule]);
  if (reach) { const P = st.geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) P.setZ(i, reachDepth((P.getX(i) - reach.from) / ((reach.to - reach.from) || 1e-3), reach.toward)); P.needsUpdate = true; st.geo.computeBoundingSphere(); }
  const key = poseKey(cast, pose) + cardKey(card);
  useLayoutEffect(() => {
    if (st.key === key) return; // hold: nothing to redraw or upload
    st.key = key; REDRAWS.n++;
    const c = st.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, st.cv.width, st.cv.height); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (card) withCard(card, () => drawCharacter(c, def, pose)); else drawCharacter(c, def, pose); st.tex.needsUpdate = true;
  }, [key, st, def, pose, dpr]); // eslint-disable-line react-hooks/exhaustive-deps
  const grp = useRef<THREE.Group>(null), blobRef = useRef<THREE.Mesh>(null), capRef = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    const g = grp.current; if (!g) return;
    const yaw = plane ?? Math.atan2(camera.position.x - p[0], camera.position.z - p[2]); g.rotation.set(0, card?.wall && plane === undefined ? yaw + Math.max(-0.2, Math.min(0.2, card.wall)) : yaw, roll + tilt);
    if (capsule && gmat && capRef.current) { const H = WORLD_FIG_H * def.scale, toppled = Math.abs(roll) > 0.35, q = -Math.sin(roll), L = q * 0.42 * H, r2: [number, number] = [Math.cos(yaw), -Math.sin(yaw)]; setGround(gmat, capRef.current, { p: [p[0] + r2[0] * L, p[1], p[2] + r2[1] * L], floor: floor - slope * L * r2[0], h: H, dir: toppled ? [0, 0] : sunShadowDir(), right: r2, op: shadowOpacity * 0.95, lift: Math.max(0, p[1] - floor), ws: (def.ws ?? 1) * (toppled ? 1.6 : 1) }); capRef.current.rotation.set(0, 0, slope ? -Math.atan(slope) : 0); return; }
    // silhouette shadow corners: feet line along the billboard's right vector, top edge thrown along the sun
    const [sx, sz] = sunShadowDir(), rx = Math.cos(yaw), rz = -Math.sin(yaw), hw = PLANE_W / 2, Lk = 0.78, jy = Math.max(0, p[1] - floor);
    if (Math.abs(roll) > 0.35) st.smat.uniforms.opacity.value = 0; // a toppled body keeps only the contact blob
    const pos = st.sgeo.attributes.position as THREE.BufferAttribute, y = floor + 0.006;
    const bx = p[0] + sx * jy, bz = p[2] + sz * jy, lo = -FOOT_V * PLANE_H * Lk, hi = (1 - FOOT_V) * PLANE_H * Lk;
    const put = (i: number, x: number, z: number) => pos.setXYZ(i, x, y - slope * (x - p[0]), z);
    put(0, bx - rx * hw + sx * lo, bz - rz * hw + sz * lo); put(1, bx + rx * hw + sx * lo, bz + rz * hw + sz * lo);
    put(2, bx - rx * hw + sx * hi, bz - rz * hw + sz * hi); put(3, bx + rx * hw + sx * hi, bz + rz * hw + sz * hi);
    pos.needsUpdate = true; st.sgeo.computeBoundingSphere();
    if (Math.abs(roll) <= 0.35) st.smat.uniforms.opacity.value = shadowOpacity * Math.max(0.25, 1 - jy * 0.9);
    if (blobRef.current) { const s = Math.max(0.35, 1 - jy * 0.55); blobRef.current.scale.set(s, s, 1); (blobRef.current.material as THREE.MeshBasicMaterial).opacity = 0.75 * Math.max(0.3, 1 - jy * 0.7);
      if (roll) { const q = -Math.sin(roll), L = q * 0.42 * (1 - FOOT_V) * PLANE_H; blobRef.current.scale.set(s * (1 + 2 * Math.abs(q)), s, 1); blobRef.current.position.set(p[0] + rx * L, floor + 0.008, p[2] + rz * L); } } // a toppling body drags its contact blob along under it
  });
  if (hide) return null;
  return (<>
    <group ref={grp} position={p}><mesh geometry={st.geo} material={mat} renderOrder={renderOrder + (mode === "blend" ? 10 : 0)} /></group>
    {capsule && gmat ? <mesh ref={capRef} material={gmat} renderOrder={1} frustumCulled={false}><primitive object={FLAT} attach="geometry" /></mesh> : shadow ? <>
      <mesh geometry={st.sgeo} material={st.smat} renderOrder={1} frustumCulled={false} />
      <mesh ref={blobRef} position={[p[0], floor + 0.008, p[2]]} rotation={[-Math.PI / 2, slope ? Math.atan(slope) : 0, 0]} renderOrder={1}><planeGeometry args={[0.62 * def.scale * (def.ws ?? 1), 0.3 * def.scale * (def.ws ?? 1)]} />
        <meshBasicMaterial map={blob()} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-4} toneMapped={false} /></mesh>
    </> : null}
  </>);
};
