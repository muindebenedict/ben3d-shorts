// Look v2 world shader: the lit materials of the sets, vehicles and props, drawn with a small extra light model on top of their own colours and textures:
// gloss (GGX), a hint of sky and ground in smooth surfaces, a sheen at grazing angles, up to 8 lamps with a finite reach, fine tarmac grain and bumps that fade
// before they get smaller than a pixel, fog with a ceiling, optional soft shadows that are sharp at the contact.
// The original materials are never touched: post2.tsx puts a copy on the mesh while the world is drawn and the original back afterwards.
import * as THREE from "three";
import type { V3 } from "../runtime";

export type Lamp2 = { p: V3; reach: number /* m, no light behind it */; col: string; k?: number };
export const MAX_LAMPS = 8;
/** shared by every copy: set once per frame */
export const W2 = {
  l2Gloss: { value: 1 }, l2Env: { value: 0.5 }, l2Rim: { value: 0.1 }, l2Sky: { value: new THREE.Color("#BFE2F7") }, l2Gnd: { value: new THREE.Color("#B9A184") }, l2RimCol: { value: new THREE.Color("#FFFFFF") },
  l2LampN: { value: 0 }, l2LampP: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4()) }, l2LampC: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Color(0, 0, 0)) },
  l2Fog: { value: new THREE.Vector3(0.9, 30, 20) } /* ceiling, length, start (m) */, l2Grain: { value: 1 }, l2Box: { value: new THREE.Vector3(26, 65, 0.03) } /* shadow map: width (m), depth range (m), tan of half the sun's size */ };

const PARS_V = `varying vec3 l2W;\n`;
const PARS_F = `
varying vec3 l2W; uniform float l2Gloss, l2Env, l2Rim, l2Grain; uniform vec3 l2Sky, l2Gnd, l2RimCol; uniform int l2LampN; uniform vec4 l2LampP[${MAX_LAMPS}]; uniform vec3 l2LampC[${MAX_LAMPS}]; uniform vec3 l2Fog; uniform vec3 l2Box;
uniform float l2Rough; uniform float l2F0;
float l2h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float l2n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(l2h(i), l2h(i + vec2(1, 0)), f.x), mix(l2h(i + vec2(0, 1)), l2h(i + vec2(1, 1)), f.x), f.y); }
float l2keep(vec2 q){ vec2 w = fwidth(q); return 1.0 - smoothstep(0.3, 0.8, max(w.x, w.y)); }   // a pattern with period 1 is gone before it is smaller than a pixel
float l2ggx(float nl, float nv, float nh, float r){ float a = r * r, a2 = a * a, d = nh * nh * (a2 - 1.0) + 1.0, k = (r + 1.0) * (r + 1.0) * 0.125; return a2 / (3.14159265 * d * d) * 0.25 / ((nl * (1.0 - k) + k) * (nv * (1.0 - k) + k)); }`;
/** 14 taps look for something between the surface and the sun, 26 taps soften the edge by how far away that is. Same position on the picture = same pattern: no flicker between frames */
const SOFT = `
float l2Ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec2 l2Vogel(float i, float n, float a){ float r = sqrt((i + 0.5) / n), t = i * 2.39996323 + a; return r * vec2(cos(t), sin(t)); }
float l2Shadow(sampler2D m, vec2 size, float k, float bias, float radius, vec4 c){
  vec3 q = c.xyz / c.w; q.z += bias; if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  float a = 6.2831853 * l2Ign(gl_FragCoord.xy), R = 0.32 / l2Box.x, sum = 0.0, n = 0.0;
  for (int i = 0; i < 14; i++) { float d = unpackRGBAToDepth(texture2D(m, q.xy + l2Vogel(float(i), 14.0, a) * R)); if (d < q.z - 0.0004) { sum += d; n += 1.0; } }
  if (n < 0.5) return 1.0;
  float gap = (q.z - sum / n) * l2Box.y, w = clamp(gap * l2Box.z * 2.0, 1.2 * l2Box.x / size.x, 0.32) / l2Box.x, s = 0.0;
  if (n > 13.5 && w * l2Box.x < 0.05) return 1.0 - k;
  for (int i = 0; i < 26; i++) s += step(q.z - w * l2Box.x * 0.02 / l2Box.y, unpackRGBAToDepth(texture2D(m, q.xy + l2Vogel(float(i), 26.0, a) * w)));
  return mix(1.0, s / 26.0, k); }`;
const LIGHT = `
{ vec3 N = normalize(geometryNormal), V = geometryViewDir, wN = inverseTransformDirection(N, viewMatrix); float nv = clamp(dot(N, V), 0.02, 1.0), fr = pow(1.0 - nv, 5.0); vec3 alb = diffuseColor.rgb; vec3 l2s = vec3(0.0);
  #if NUM_DIR_LIGHTS > 0
  { vec3 L = directLight.direction, H = normalize(L + V); float nl = clamp(dot(N, L), 0.0, 1.0); if (nl > 0.0) l2s += directLight.color * nl * min(6.0, l2ggx(nl, nv, clamp(dot(N, H), 0.0, 1.0), l2Rough)) * (l2F0 + (1.0 - l2F0) * pow(1.0 - clamp(dot(V, H), 0.0, 1.0), 5.0)) * l2Gloss; }
  #endif
  { vec3 R = inverseTransformDirection(reflect(-V, N), viewMatrix); float smoothK = 1.0 - l2Rough; l2s += mix(l2Gnd, l2Sky, smoothstep(-0.25, 0.4, R.y)) * (l2F0 + 0.3 * smoothK * fr) * smoothK * l2Env; }
  float up = 0.5 + 0.5 * wN.y; l2s += l2RimCol * alb * pow(1.0 - nv, 3.0) * l2Rim * mix(0.4, 1.0, up) * (1.0 - 0.85 * abs(wN.y));                         // sheen: walls and round things, not the far floor
  for (int i = 0; i < ${MAX_LAMPS}; i++) { if (i >= l2LampN) break; vec3 d3 = l2LampP[i].xyz - l2W; float d = length(d3), w = clamp(1.0 - pow(d / l2LampP[i].w, 4.0), 0.0, 1.0); if (w <= 0.0) continue;
    vec3 L = normalize((viewMatrix * vec4(d3, 0.0)).xyz); float nl = clamp(dot(N, L) * 0.85 + 0.15, 0.0, 1.0); vec3 C = l2LampC[i] * w * w * pow(max(d, 0.05), -1.8); C = C / (1.0 + 0.3 * max(C.r, max(C.g, C.b)));   // right next to the bulb it bends over instead of burning out
    reflectedLight.directDiffuse += C * nl * alb * RECIPROCAL_PI; vec3 H = normalize(L + V); l2s += C * nl * min(4.0, l2ggx(max(nl, 0.02), nv, clamp(dot(N, H), 0.0, 1.0), max(0.3, l2Rough))) * l2F0 * l2Gloss; }
  reflectedLight.directDiffuse += l2s; }`;
const GRAIN = `
{ vec2 p = l2W.xz; float g = 0.42 * (l2n(p * 26.0) - 0.5) * l2keep(p * 26.0) + 0.34 * (l2n(p * 61.0 + 7.3) - 0.5) * l2keep(p * 61.0) + 0.24 * (l2n(p * 140.0 + 3.1) - 0.5) * l2keep(p * 140.0); diffuseColor.rgb *= 1.0 + 0.5 * l2Grain * g; }`;

export type W2Kind = { soft?: boolean };
const kindOf = (m: THREE.Material): "tar" | "plain" => (/^(asphalt|tar|road|h3\|(patch|worn|crack))/.test((m as THREE.MeshLambertMaterial).map?.name ?? "") ? "tar" : "plain");
type Lit = THREE.MeshLambertMaterial | THREE.MeshPhongMaterial;
const isLit = (m: THREE.Material): m is Lit => (m as THREE.MeshLambertMaterial).isMeshLambertMaterial === true || (m as THREE.MeshPhongMaterial).isMeshPhongMaterial === true;
const COPY = new Map<string, WeakMap<THREE.Material, { m: THREE.Material; v: number }>>();

/** what a mesh is drawn with in the world pass. Lit and solid: a copy with the new light. Everything else (pictures, screens, signs, glass) stays as it is */
export const worldMat = (src: THREE.Material, o: W2Kind = {}): THREE.Material => {
  if (!isLit(src) || src.transparent) return src; const id = o.soft ? "s" : "h"; let map = COPY.get(id); if (!map) COPY.set(id, (map = new WeakMap())); let hit = map.get(src);
  if (!hit || hit.v !== src.version) { hit?.m.dispose(); const m = src.clone() as Lit, ph = (src as THREE.MeshPhongMaterial).isMeshPhongMaterial ? (src as THREE.MeshPhongMaterial) : null, tar = kindOf(src) === "tar", leaf = src.alphaTest > 0;
    const sp = ph ? Math.max(ph.specular.r, ph.specular.g, ph.specular.b) : 0, rough = ph ? Math.max(0.16, Math.sqrt(2 / (ph.shininess + 2))) : tar ? 0.77 : 0.86, f0 = ph ? 0.04 + 0.06 * sp : 0.03; if (ph) (m as THREE.MeshPhongMaterial).specular.set(0);
    const own = { l2Rough: { value: rough }, l2F0: { value: f0 } };
    m.onBeforeCompile = (s, r) => { src.onBeforeCompile(s, r); Object.assign(s.uniforms, W2, own); s.vertexShader = PARS_V + s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>\n { vec4 q = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n q = instanceMatrix * q;\n #endif\n l2W = (modelMatrix * q).xyz; }`);
      let f = s.fragmentShader.replace("#include <bumpmap_pars_fragment>", THREE.ShaderChunk.bumpmap_pars_fragment.replace("return vec2( dBx, dBy );", "return vec2( dBx, dBy ) * l2keep( vBumpMapUv * 48.0 );")) // seams and pores fade before they flicker
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n${LIGHT}`).replace("#include <fog_fragment>", `#ifdef USE_FOG\n gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, l2Fog.x * (1.0 - exp(-max(vFogDepth - l2Fog.z, 0.0) / l2Fog.y)));\n#endif`);
      if (tar) f = f.replace("#include <map_fragment>", `#include <map_fragment>\n${GRAIN}`); if (leaf) f = f.replace("#include <opaque_fragment>", "#include <opaque_fragment>\n gl_FragColor.a = 0.9; // no ink round leaves and nets. 0.9 and not less: post2 reads the share of the pixel that is covered from the same channel");
      if (o.soft) f = f.replace("#include <shadowmap_pars_fragment>", `#include <shadowmap_pars_fragment>\n#ifdef USE_SHADOWMAP\n${SOFT}\n#endif`).replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace("getShadow( directionalShadowMap", "l2Shadow( directionalShadowMap"));
      s.fragmentShader = f.replace("#include <common>", `#include <common>\n${PARS_F}`); };
    m.customProgramCacheKey = () => `look2${id}${tar ? "t" : ""}${leaf ? "l" : ""}|${src.customProgramCacheKey()}`; m.userData = src.userData; hit = { m, v: src.version }; map.set(src, hit); }
  const m = hit.m as Lit; m.color.copy(src.color); m.emissive.copy(src.emissive); m.emissiveIntensity = src.emissiveIntensity; m.opacity = src.opacity; m.map = src.map; m.visible = src.visible; return m; };

/** colour of the nearest lamps. Sets draw every lamp glow as a flat square of additive light: its middle is where the lamp is, so no set needs a list */
type Glow = { p: V3; r: number; col: THREE.Color; floor: boolean };
const GLOWS = new WeakMap<THREE.BufferGeometry, Glow[]>();
const middle = (t: THREE.Texture | null): THREE.Color => { const cv = t?.image as HTMLCanvasElement | undefined, c = new THREE.Color("#FFD890"); if (!cv?.getContext) return c; const d = cv.getContext("2d")!.getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data; return d[3] ? c.setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace) : c; };
export const glowsOf = (g: THREE.BufferGeometry, m: THREE.MeshBasicMaterial): Glow[] => { const hit = GLOWS.get(g); if (hit) return hit; const P = g.attributes.position as THREE.BufferAttribute, out: Glow[] = [], col = middle(m.map), n = g.index ? 4 : 6, box = new THREE.Box3(), v = new THREE.Vector3(), c = new THREE.Vector3(), s = new THREE.Vector3();
  if (P.count % n === 0 && P.count / n <= 400) for (let i = 0; i < P.count; i += n) { box.makeEmpty(); for (let j = 0; j < n; j++) box.expandByPoint(v.fromBufferAttribute(P, i + j)); box.getCenter(c); box.getSize(s); out.push({ p: [c.x, c.y, c.z], r: Math.max(s.x, s.y, s.z), col, floor: s.y < 0.02 && s.x > 0.3 && s.z > 0.3 }); }
  GLOWS.set(g, out); return out; };
/** the 8 lamps that matter for this picture: nearest to what the camera looks at */
export const pickLamps = (all: Lamp2[], near: THREE.Vector3): Lamp2[] => all.map((l) => ({ l, d: Math.hypot(l.p[0] - near.x, l.p[1] - near.y, l.p[2] - near.z) - 0.6 * l.reach })).sort((a, b) => a.d - b.d).slice(0, MAX_LAMPS).map((q) => q.l);
export const setLamps = (L: Lamp2[], boost: number) => { W2.l2LampN.value = boost > 0 ? Math.min(MAX_LAMPS, L.length) : 0; L.slice(0, MAX_LAMPS).forEach((l, i) => { W2.l2LampP.value[i].set(l.p[0], l.p[1], l.p[2], l.reach); W2.l2LampC.value[i].set(l.col).multiplyScalar(boost * (l.k ?? 1)); }); };
