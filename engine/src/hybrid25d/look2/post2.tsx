// Look v2 picture: draws one frame in two steps so the flat figures never get what is meant for the world.
//   1  the solid world (sets, vehicles, props, sky) into a linear buffer with depth -> contact shade (SSAO), far-edge ink, glow, film curve
//   2  over it, with the depth of the world: glass, light cards, rain, fog planes, contact shadows and the figures, drawn as always
// So windshields never get black edges, and figures keep their palette without a double halo: the mask is the order of the two steps, nothing has to be cut out.
// Mounted by the Stage only with lookV2. When the CCTV grade or the camera smear own the frame they call scene.userData.look2 instead of drawing the scene themselves.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { Look2On, Mood2Def } from "./presets2";
import type { Lamp2 } from "./world2";
import { glowsOf, pickLamps, setLamps, W2, worldMat } from "./world2";
import { SUN } from "../runtime";
import type { V3 } from "../runtime";

const vert = `varying vec2 v; void main(){ v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
/** 1 / distance is a straight line in the depth buffer: near * far drop out */
const DEPTH = `uniform sampler2D dep; uniform vec2 nf; float iz(vec2 q){ return mix(1.0 / nf.x, 1.0 / nf.y, texture2D(dep, q).x); }`;
const AO = `varying vec2 v; uniform vec2 tan2; uniform vec2 px; ${DEPTH}
vec3 at(vec2 q){ float z = 1.0 / iz(q); return vec3((q * 2.0 - 1.0) * tan2 * z, -z); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){ vec3 P = at(v); float z = -P.z, keep = 1.0 - smoothstep(14.0, 32.0, z); if (keep <= 0.0) { gl_FragColor = vec4(1.0, z / 400.0, 0.0, 1.0); return; }
  vec3 a = at(v + vec2(px.x, 0.0)) - P, b = P - at(v - vec2(px.x, 0.0)), c = at(v + vec2(0.0, px.y)) - P, d = P - at(v - vec2(0.0, px.y)); vec3 N = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d));
  float rot = 6.2831853 * ign(gl_FragCoord.xy), o0 = 0.0, o1 = 0.0;
  for (int i = 0; i < 16; i++) { bool wide = i >= 8; float R = wide ? 0.60 : 0.16, n = mod(float(i), 8.0), r = sqrt((n + 0.5) / 8.0), t = n * 2.39996323 + rot + (wide ? 1.7 : 0.0);
    vec2 uv = v + r * vec2(cos(t), sin(t)) * R / (2.0 * tan2 * z); if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) continue; vec3 Q = at(uv) - P; float l = length(Q), h = max(0.0, dot(Q, N) / max(l, 1e-3) - 0.12) * (1.0 - smoothstep(R * 0.8, R * 2.0, l)); if (wide) o1 += h; else o0 += h; }
  float k = clamp(1.0 - 0.75 * min(1.0, o0 / 8.0 * 2.6) - 0.42 * min(1.0, o1 / 8.0 * 2.6), 0.15, 1.0); gl_FragColor = vec4(mix(1.0, k, keep), z / 400.0, 0.0, 1.0); }`;
const BLUR = `varying vec2 v; uniform sampler2D src; uniform vec2 dir; void main(){ vec2 c = texture2D(src, v).xy; float s = c.x, w = 1.0; for (int i = -4; i <= 4; i++) { if (i == 0) continue; vec2 q = texture2D(src, v + dir * float(i)).xy; float k = abs(q.y - c.y) > 0.05 * c.y ? 0.0 : 1.0 - abs(float(i)) * 0.18; s += q.x * k; w += k; } gl_FragColor = vec4(s / w, c.y, 0.0, 1.0); }`;
/** bright parts only: lamps, windows, sun on paint. A white wall in the sun stays under the limit */
const BRIGHT = `varying vec2 v; uniform sampler2D src, mask; uniform vec2 px; uniform float cut, hid; void main(){ vec3 s = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 c = texture2D(src, v + px * (vec2(mod(float(i), 2.0), floor(float(i) / 2.0)) * 2.0 - 1.0)).rgb; float m = max(c.r, max(c.g, c.b)); s += min(c, vec3(6.0)) * smoothstep(cut, cut * 1.7, m) / (1.0 + 0.35 * m); } gl_FragColor = vec4(s * 0.25 * (1.0 - hid * texture2D(mask, v).a), 1.0); }`;
/** where the flat figures stand in front of the world, small: light that a figure hides must not glow through its head */
const MASKV = `varying vec2 v; uniform float pull; uniform mat3 uvm; void main(){ v = (uvm * vec3(uv, 1.0)).xy; vec4 p = vec4(position, 1.0);
#ifdef USE_INSTANCING
 p = instanceMatrix * p;
#endif
 p = modelViewMatrix * p; gl_Position = projectionMatrix * p; vec4 q = projectionMatrix * (p + vec4(0.0, 0.0, pull, 0.0)); gl_Position.z = q.z / q.w * gl_Position.w; }`;
const MASK = `varying vec2 v; uniform sampler2D map, dep; uniform vec2 inv; uniform float op; void main(){ float a = texture2D(map, v).a * op; if (a < 0.02 || gl_FragCoord.z > texture2D(dep, gl_FragCoord.xy * inv).x + 1e-5) discard; gl_FragColor = vec4(a); }`;
const GAUSS = `varying vec2 v; uniform sampler2D src; uniform vec2 dir; void main(){ vec3 s = texture2D(src, v).rgb * 0.227; s += (texture2D(src, v + dir * 1.385).rgb + texture2D(src, v - dir * 1.385).rgb) * 0.316; s += (texture2D(src, v + dir * 3.231).rgb + texture2D(src, v - dir * 3.231).rgb) * 0.0705; gl_FragColor = vec4(s, 1.0); }`;
const GLOW = `uniform sampler2D b1, b2, b3; uniform float bloom; vec3 glow(vec2 q){ return bloom * (texture2D(b1, q).rgb + 0.7 * texture2D(b2, q).rgb + 0.7 * texture2D(b3, q).rgb); }`;
/** share of the glow that lies under the figures; the rest (0.45) goes over everything, so a figure gets 0.45 of the glow */
const UNDER = 0.55;
const OUT = `varying vec2 v; uniform sampler2D src, ao; uniform vec2 px; uniform float aoOn, ssaa, ink, acesK, expo, sat, lift, fog0, fogLen, fogMax; uniform vec2 sunDir; uniform vec3 inkCol, aoCol; ${DEPTH} ${GLOW}
float film(float x){ return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); }
vec3 srgb(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c)); }
void main(){ float c0 = iz(v), z = 1.0 / c0; vec4 s = texture2D(src, v);
  if (ssaa > 0.5) { vec2 r = px * mix(0.25, 0.62, smoothstep(20.0, 110.0, z)); s = 0.25 * (texture2D(src, v + r * vec2(0.92, 0.38)) + texture2D(src, v + r * vec2(-0.38, 0.92)) + texture2D(src, v + r * vec2(-0.92, -0.38)) + texture2D(src, v + r * vec2(0.38, -0.92))); }
  // alpha = covered samples of 4 (a leaf counts 0.9). Where a crack or an edge shows the page behind the canvas the pixel stays that much see-through, as in the original look: counted as full it was mixed with black
  float cover = ssaa > 0.5 ? min(1.0, s.a / 0.9) : max(0.0, ceil(s.a * 4.0 - 0.1) * 0.25); vec3 c = s.rgb / max(cover, 0.05); if (aoOn > 0.5) { float a = texture2D(ao, v).x; c *= mix(aoCol, vec3(1.0), a) * mix(1.0, a, 0.6); }
  c = max(c, vec3(0.0)); vec3 x = c * expo, f = vec3(film(x.r), film(x.g), film(x.b)) / film(2.0 * expo); float m = max(x.r, max(x.g, x.b)); f = mix(f, x / max(m, 1e-4) * film(m) / film(2.0 * expo), 0.6 * (1.0 - smoothstep(0.55, 1.8, m))); /* keeps the hue: a curve per channel turns blue sky into cyan. Very bright light still goes towards white */ c = mix(c, f, acesK); c = clamp(mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, sat), 0.0, 1.0); c = srgb(c); c += lift * pow(vec3(1.0) - c, vec3(7.0));
  if (ink > 0.0) { vec2 dx = vec2(px.x, 0.0), dy = vec2(0.0, px.y); float l = iz(v - dx), r = iz(v + dx), d = iz(v - dy), u = iz(v + dy), e = (l + r + d + u - 4.0 * c0) / c0; // > 0 only on the far side of an edge, 0 on every flat surface
    float l2 = iz(v - 2.5 * dx), r2 = iz(v + 2.5 * dx), d2 = iz(v - 2.5 * dy), u2 = iz(v + 2.5 * dy), e2 = (l2 + r2 + d2 + u2 - 4.0 * c0) / c0, k1 = smoothstep(0.06, 0.18, e), k2 = smoothstep(0.08, 0.24, e2);
    if (max(k1, k2) > 0.0) { float nz = 1.0 / max(max(max(l, r), max(d, u)), max(max(l2, r2), max(d2, u2))), leaf = min(min(texture2D(src, v - 2.5 * dx).a, texture2D(src, v + 2.5 * dx).a), min(texture2D(src, v - 2.5 * dy).a, texture2D(src, v + 2.5 * dy).a));
      vec2 g = vec2(r2 - l2, u2 - d2); float dark = smoothstep(-0.2, 0.35, dot(g / max(length(g), 1e-6), sunDir)); // the near thing lies towards the sun: this is its shadow side
      float far = (1.0 - smoothstep(18.0, 60.0, nz)) * (1.0 - fogMax * (1.0 - exp(-max(nz - fog0, 0.0) / fogLen))); c = mix(c, inkCol, ink * far * step(0.96, min(leaf, s.a)) * max(k1 * mix(0.34, 1.0, dark), k2 * dark)); } }
  vec3 b = clamp(glow(v) * ${UNDER.toFixed(2)}, 0.0, 1.0); c = 1.0 - (1.0 - c) * (1.0 - b); gl_FragColor = vec4(c * cover, cover); }`;
const OVER = `varying vec2 v; ${GLOW} void main(){ gl_FragColor = vec4(clamp(glow(v) * ${(1 - UNDER).toFixed(2)}, 0.0, 1.0), 0.0); }`;

const half = (w: number, h: number, type: THREE.TextureDataType = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
const quadMat = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, o: Partial<THREE.ShaderMaterialParameters> = {}) => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o });
const U = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }])) as Record<string, THREE.IUniform>;

class Pipe {
  world: THREE.WebGLRenderTarget; small: THREE.WebGLRenderTarget; ao: THREE.WebGLRenderTarget[] = []; b: THREE.WebGLRenderTarget[][] = [];
  scene = new THREE.Scene(); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); cam = new THREE.Camera(); W: number; H: number;
  mAo = quadMat(AO, U({ dep: null, nf: new THREE.Vector2(), tan2: new THREE.Vector2(), px: new THREE.Vector2() })); mBlur = quadMat(BLUR, U({ src: null, dir: new THREE.Vector2() })); mBright = quadMat(BRIGHT, U({ src: null, mask: null, hid: 0, px: new THREE.Vector2(), cut: 1.05 })); mGauss = quadMat(GAUSS, U({ src: null, dir: new THREE.Vector2() }));
  mOut = quadMat(OUT, U({ src: null, ao: null, dep: null, nf: new THREE.Vector2(), px: new THREE.Vector2(), aoOn: 0, ssaa: 0, ink: 0, acesK: 1, expo: 0.8, sat: 1, lift: 0, fog0: 20, fogLen: 40, fogMax: 0.9, sunDir: new THREE.Vector2(), inkCol: new THREE.Vector3(0.17, 0.1, 0.07), aoCol: new THREE.Color("#8FA0D8"), b1: null, b2: null, b3: null, bloom: 0 }));
  mOver = quadMat(OVER, U({ b1: null, b2: null, b3: null, bloom: 0 }), { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  depthOnly = new Map<string, THREE.MeshBasicMaterial>(); hides = new Map<string, THREE.ShaderMaterial>(); mask: THREE.WebGLRenderTarget; cards = new THREE.Scene(); /* stand-ins of the figures for the mask */
  constructor(W: number, H: number, readonly ssaa: boolean, ssao: boolean) { this.W = W; this.H = H; const k = ssaa ? 2 : 1; this.quad.frustumCulled = false; this.scene.add(this.quad);
    this.world = new THREE.WebGLRenderTarget(W * k, H * k, { type: THREE.HalfFloatType, samples: ssaa ? 0 : 4, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true }); this.world.depthTexture = new THREE.DepthTexture(W * k, H * k, THREE.UnsignedIntType); this.world.depthTexture.minFilter = this.world.depthTexture.magFilter = THREE.NearestFilter;
    this.small = new THREE.WebGLRenderTarget(1, 1); const h = (n: number, i: number) => Math.ceil(n / 2 ** i); this.mask = half(h(W, 2), h(H, 2), THREE.UnsignedByteType); this.cards.matrixWorldAutoUpdate = false; if (ssao) this.ao = [half(h(W, 1), h(H, 1)), half(h(W, 1), h(H, 1))]; this.b = [2, 3, 4].map((i) => [half(h(W, i), h(H, i)), half(h(W, i), h(H, i))]); }
  pass(r: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; r.setRenderTarget(to); r.render(this.scene, this.cam); }
  dispose() { this.world.depthTexture?.dispose(); [this.world, this.small, this.mask, ...this.ao, ...this.b.flat()].forEach((t) => t.dispose()); [this.mAo, this.mBlur, this.mBright, this.mGauss, this.mOut, this.mOver, ...this.depthOnly.values(), ...this.hides.values()].forEach((m) => m.dispose()); this.quad.geometry.dispose(); }
}
/** all that a pass may change on the renderer, the camera and the scene: noted first, put back whatever happens in between. A film draws hundreds of frames with the same three */
const stateOf = (r: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => { const auto = r.autoClear, to = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(), sm = r.shadowMap.autoUpdate, layers = camera.layers.mask, over = scene.overrideMaterial, bg = scene.background;
  return { col, a, back: () => { r.autoClear = auto; r.setRenderTarget(to); r.setClearColor(col, a); r.shadowMap.autoUpdate = sm; camera.layers.mask = layers; scene.overrideMaterial = over; scene.background = bg; } }; };
type M = THREE.Mesh & { material: THREE.Material | THREE.Material[] };
const shown = (o: THREE.Object3D | null): boolean => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
/** the same shape at the same place, for another scene */
const standIn = (o: M, m: THREE.Material): THREE.Mesh => { const im = o as unknown as THREE.InstancedMesh; let q: THREE.Mesh; if (im.isInstancedMesh) { const k = new THREE.InstancedMesh(o.geometry, m, 0); k.instanceMatrix = im.instanceMatrix; k.count = im.count; q = k; } else q = new THREE.Mesh(o.geometry, m); q.matrixAutoUpdate = false; q.frustumCulled = false; q.matrixWorld.copy(o.matrixWorld); return q; };
/** a flat picture that stands in the world (figures in cut-out mode, the ball): drawn in the second step like the see-through things */
const flatCard = (m: THREE.Material) => !!m.userData.card2 || ((m as THREE.MeshBasicMaterial).isMeshBasicMaterial === true && m.alphaTest > 0 && !m.toneMapped);
const second = (m: THREE.Material | THREE.Material[]) => (Array.isArray(m) ? m.some((q) => q.transparent || flatCard(q)) : m.transparent || flatCard(m));

/** lamps of the set: from the glow cards it draws. A pool on the floor stands for a lamp 2.4 m above it, unless a glow hangs there already */
const lampsOf = (glows: { p: V3; r: number; col: THREE.Color; floor: boolean }[]): Lamp2[] => { const out: Lamp2[] = [], near = (p: V3, d: number, flat = false) => out.some((l) => Math.hypot(l.p[0] - p[0], flat ? 0 : l.p[1] - p[1], l.p[2] - p[2]) < d);
  for (const g of glows.filter((q) => !q.floor).sort((a, b) => b.r - a.r)) if (!near(g.p, 0.8)) out.push({ p: [g.p[0], g.p[1], g.p[2] + 0.12], reach: Math.min(9, 3.2 + 3 * g.r), col: `#${g.col.getHexString()}`, k: Math.min(1.15, 0.35 + 0.55 * g.r) });
  for (const g of glows.filter((q) => q.floor && q.r > 0.9).sort((a, b) => b.r - a.r)) { const p: V3 = [g.p[0], g.p[1] + 2.4, g.p[2]]; if (!near(p, 1.4, true)) out.push({ p, reach: Math.min(8, 3.6 + g.r), col: `#${g.col.getHexString()}`, k: 0.7 }); } return out; };

export const LookPost: React.FC<{ look: Look2On; mood: Mood2Def; own: boolean /* this owns the frame (no CCTV grade, no smear) */; lookAt: V3; w: number; h: number; shadowBox?: number }> = ({ look, mood, own, lookAt, w, h, shadowBox }) => {
  const gl = useThree((s) => s.gl), scene = useThree((s) => s.scene), camera = useThree((s) => s.camera) as THREE.PerspectiveCamera, dbs = useMemo(() => gl.getDrawingBufferSize(new THREE.Vector2()), [gl, w, h]);
  const pipe = useMemo(() => new Pipe(dbs.x, dbs.y, look.ssaa, look.ssao), [dbs.x, dbs.y, look.ssaa, look.ssao]); useEffect(() => () => pipe.dispose(), [pipe]);
  const draw = () => { const r = gl, P = pipe, near = camera.near, far = camera.far, meshes: { o: M; m: M["material"] }[] = [], cards: { o: M; m: THREE.MeshBasicMaterial }[] = [], glows: { p: V3; r: number; col: THREE.Color; floor: boolean }[] = [], state = stateOf(r, scene, camera), sun = new THREE.Vector3(), W = new THREE.Vector3();
    scene.updateMatrixWorld(); camera.updateMatrixWorld();
    const wantLamps = !Array.isArray(look.lamps) && mood.lamps > 0;
    scene.traverse((o) => { if ((o as unknown as THREE.Light).isLight) { o.layers.enable(1); if ((o as THREE.DirectionalLight).isDirectionalLight) { sun.copy(SUN); if (look.noShadows === "sun") o.castShadow = false; } return; } const q = o as M; if (!q.material) return; const late = second(q.material); q.layers.set(late ? 1 : 0); if (!late) meshes.push({ o: q, m: q.material });
      else if (!Array.isArray(q.material) && flatCard(q.material) && (q.material as THREE.MeshBasicMaterial).map) { if (shown(q)) cards.push({ o: q, m: q.material as THREE.MeshBasicMaterial }); }
      else if (wantLamps && q.isMesh && !Array.isArray(q.material) && q.material.blending === THREE.AdditiveBlending && /^v3add\|(halo|pool)/.test((q.material as THREE.MeshBasicMaterial).map?.name ?? "")) for (const g of glowsOf(q.geometry, q.material as THREE.MeshBasicMaterial)) { W.set(...g.p).applyMatrix4(q.matrixWorld); glows.push({ ...g, p: [W.x, W.y, W.z] }); } });
    // what the world shader needs this frame
    const B = mood.band, fog = scene.fog as THREE.Fog | null, lamps = Array.isArray(look.lamps) ? look.lamps : lampsOf(glows); W2.l2Env.value = mood.env; W2.l2Rim.value = mood.rim; W2.l2Sky.value.set(B.sky[1]); W2.l2Gnd.value.set(B.hemiGround); W2.l2RimCol.value.set(B.rim ?? B.hemiSky).multiplyScalar(2.2);
    const fog0 = mood.fogAt ? mood.fogAt * camera.position.distanceTo(W.set(...lookAt)) : fog?.near ?? 1e4; W2.l2Fog.value.set(mood.fogMax, mood.fogLen, fog0); setLamps(pickLamps(lamps, W.set(...lookAt)), Array.isArray(look.lamps) ? 1 : mood.lamps * (typeof look.lamps === "number" ? look.lamps : 1)); if (shadowBox) W2.l2Box.value.x = 2 * shadowBox;
    if (look.world) for (const q of meshes) q.o.material = Array.isArray(q.m) ? q.m.map((x) => worldMat(x, { soft: look.softShadows })) : worldMat(q.m, { soft: look.softShadows });
    const back = () => { for (const q of meshes) q.o.material = q.m; };
    try {
      r.setClearColor(0x000000, 0);
      if (r.shadowMap.enabled && r.shadowMap.needsUpdate) { camera.layers.enableAll(); r.setRenderTarget(P.small); r.render(scene, camera); } // the shadow map takes everything that casts, see-through or not: baked once, before the picture is split
      camera.layers.set(0); r.setRenderTarget(P.world); r.autoClear = true; r.render(scene, camera); back();
      const T = P.world.texture, dep = P.world.depthTexture, px = new THREE.Vector2(1 / P.W, 1 / P.H), ty = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
      if (look.ssao) { const u = P.mAo.uniforms, [a, b] = P.ao; u.dep.value = dep; u.nf.value.set(near, far); u.tan2.value.set(ty * camera.aspect, ty); u.px.value.set(2 / P.W, 2 / P.H); P.pass(r, P.mAo, a); P.mBlur.uniforms.src.value = a.texture; P.mBlur.uniforms.dir.value.set(2 / P.W, 0); P.pass(r, P.mBlur, b); P.mBlur.uniforms.src.value = b.texture; P.mBlur.uniforms.dir.value.set(0, 2 / P.H); P.pass(r, P.mBlur, a); }
      const bloom = look.bloom * mood.bloom; if (bloom > 0) {
        if (cards.length) figureMask(r, P, camera, cards, dep);
        P.mBright.uniforms.mask.value = P.mask.texture; P.mBright.uniforms.hid.value = cards.length ? 1 : 0; P.mBright.uniforms.src.value = T; P.mBright.uniforms.px.value.set(1 / P.W, 1 / P.H); P.pass(r, P.mBright, P.b[0][0]); P.b.forEach(([a, b], i) => { const g = P.mGauss.uniforms; g.src.value = i ? P.b[i - 1][0].texture : a.texture; g.dir.value.set(1 / a.width, 0); P.pass(r, P.mGauss, b); g.src.value = b.texture; g.dir.value.set(0, 1 / a.height); P.pass(r, P.mGauss, a); }); }
      // the finished world goes on the canvas
      sun.transformDirection(camera.matrixWorldInverse); const u = P.mOut.uniforms, sl = Math.hypot(sun.x, sun.y) || 1; u.src.value = T; u.dep.value = dep; u.nf.value.set(near, far); u.px.value.copy(px).multiplyScalar(Math.max(1, Math.min(P.W, P.H) / 1080)); u.aoOn.value = look.ssao ? 1 : 0; if (look.ssao) u.ao.value = P.ao[0].texture; u.ssaa.value = look.ssaa ? 1 : 0;
      u.ink.value = look.ink; u.acesK.value = look.aces; u.expo.value = mood.exposure; u.sat.value = mood.sat * look.sat; u.lift.value = mood.lift * look.lift; u.fog0.value = fog0; u.fogLen.value = mood.fogLen; u.fogMax.value = mood.fogMax; u.sunDir.value.set(sun.x / sl, sun.y / sl); u.bloom.value = bloom; P.b.forEach(([a], i) => { u[`b${i + 1}`].value = a.texture; P.mOver.uniforms[`b${i + 1}`].value = a.texture; });
      r.autoClear = true; P.pass(r, P.mOut, null); r.autoClear = false; scene.background = null; // the sky is in the picture already
      // depth of the world once more, straight into the canvas: figures behind a car door get the same smooth edge as before
      const own2: THREE.Material[] = [], dm = (x: THREE.Material) => { if (!ownShape(x)) return depthMat(P, x); if (x.colorWrite) { x.colorWrite = false; own2.push(x); } return x; };
      for (const q of meshes) q.o.material = Array.isArray(q.m) ? q.m.map(dm) : dm(q.m); try { r.render(scene, camera); } finally { own2.forEach((x) => { x.colorWrite = true; }); } back();
      camera.layers.set(1); r.render(scene, camera);
      if (bloom > 0) { P.mOver.uniforms.bloom.value = bloom; P.pass(r, P.mOver, null); }
    } finally { back(); state.back(); } };
  scene.userData.look2 = draw; useEffect(() => () => { delete scene.userData.look2; }, [scene]);
  return own ? <Own /> : null;
};
/** where the figures are, for the glow. Its own scene (no lights, no sets) and the shadow map locked: a pass of the real scene without its lights once cost every later frame of a film the sun shadows (h25-look2-frames.mjs draws frames 0, 1, 2 in one tab to prove it stays away) */
const figureMask = (r: THREE.WebGLRenderer, P: Pipe, camera: THREE.Camera, cards: { o: M; m: THREE.MeshBasicMaterial }[], dep: THREE.Texture | null) => { const state = stateOf(r, P.cards, camera), need = r.shadowMap.needsUpdate;
  try { r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.autoClear = true; camera.layers.set(0); P.cards.clear(); for (const q of cards) P.cards.add(standIn(q.o, maskMat(P, q.m, dep))); r.setRenderTarget(P.mask); r.render(P.cards, camera); }
  finally { P.cards.clear(); r.shadowMap.needsUpdate = need; state.back(); } };
const maskMat = (P: Pipe, m: THREE.MeshBasicMaterial, dep: THREE.Texture | null) => { let q = P.hides.get(m.uuid); if (!q) { q = new THREE.ShaderMaterial({ vertexShader: MASKV, fragmentShader: MASK, uniforms: U({ map: null, dep: null, inv: new THREE.Vector2(1 / P.mask.width, 1 / P.mask.height), op: 1, uvm: new THREE.Matrix3(), pull: +(/h25pull([\d.]+)/.exec(m.customProgramCacheKey())?.[1] ?? 0) }), side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }); P.hides.set(m.uuid, q); }
  const u = q.uniforms; u.map.value = m.map; u.dep.value = dep; u.op.value = m.transparent ? m.opacity : 1; if (m.map!.matrixAutoUpdate) m.map!.updateMatrix(); u.uvm.value.copy(m.map!.matrix); return q; };
/** the shader moves the points itself (ink lines, hulls): only the material itself knows the shape */
const ownShape = (m: THREE.Material) => (m as THREE.ShaderMaterial).isShaderMaterial === true;
const depthMat = (P: Pipe, m: THREE.Material): THREE.Material => { const map = m.alphaTest > 0 ? (m as THREE.MeshBasicMaterial).map : null, key = [m.side, m.depthWrite, m.depthTest, m.alphaTest, map?.uuid, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits].join("|"); let d = P.depthOnly.get(key); if (!d) { d = new THREE.MeshBasicMaterial({ colorWrite: false, side: m.side, depthWrite: m.depthWrite, depthTest: m.depthTest, alphaTest: m.alphaTest, map, fog: false, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits }); P.depthOnly.set(key, d); } return d; };
/** priority 1: fiber stops drawing by itself, this owns the frame */
const Own: React.FC = () => { useFrame(({ scene }) => { (scene.userData.look2 as undefined | (() => void))?.(); }, 1); return null; };
