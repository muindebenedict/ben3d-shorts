// Hybrid25D v2 CCTV grade inside WebGL (fxMode "gl"): replaces 4 full-frame CSS mix-blend layers (saturation, multiply,
// color, screen) + the scanline gradient + both vignettes, which forced Chrome to rasterize and composite the whole frame
// several times (x1.48-1.71 frame time on the GitHub runner, rules/HYBRID-25D-V2-AUDIT.md 6c).
// One extra step per frame: render the scene as usual, copy the framebuffer (already sRGB-encoded, exactly what CSS would
// blend over) into a texture, then draw ONE clip-space quad that applies the same W3C compositing formulas in the same
// order, in the same sRGB space. HUD (brackets, clock, REC dot, grain) stays crisp SVG on top with plain alpha.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { CCTV } from "./frames";

const rgb = (hex: string) => { const n = parseInt(hex.replace("#", ""), 16); return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };
const vert = `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// CSS compositing (W3C Compositing Level 1): Lum / ClipColor / SetLum for the non-separable modes; css-pixel coordinates
// (top-left origin) for the gradients, so scanline phase and vignette ellipses match the DOM layers.
const frag = `
uniform sampler2D src; uniform vec2 size; uniform vec2 css;
uniform float bandVig; uniform vec3 bandVigCol;
uniform float desat; uniform vec3 tint; uniform float tintA; uniform vec3 hue; uniform float hueA; uniform vec3 scr; uniform float scrA;
uniform float scanA; uniform float scanGap; uniform vec3 vigCol; uniform float vigA; uniform float vigStop;
float lum(vec3 c){ return dot(c, vec3(0.3, 0.59, 0.11)); }
vec3 clipColor(vec3 c){ float l = lum(c), n = min(c.r, min(c.g, c.b)), x = max(c.r, max(c.g, c.b));
  if (n < 0.0) c = l + (c - l) * l / (l - n); if (x > 1.0) c = l + (c - l) * (1.0 - l) / (x - l); return c; }
vec3 setLum(vec3 c, float l){ return clipColor(c + (l - lum(c))); }
// radial-gradient(ellipse at cx cy, transparent stop, col 100%): farthest-corner ellipse = farthest-side radii * sqrt(2)
float ellipseT(vec2 p, vec2 c, float stop){ vec2 r = max(c, css - c) * 1.41421356; vec2 q = (p - c) / r; return clamp((length(q) - stop) / (1.0 - stop), 0.0, 1.0); }
void main(){
  vec2 px = gl_FragCoord.xy; vec3 c = texture2D(src, px / size).rgb;
  vec2 p = vec2(px.x, size.y - px.y) * (css / size);                      // css px, top-left origin
  float a = bandVig * ellipseT(p, css * vec2(0.5, 0.48), 0.58); c = mix(c, bandVigCol, a);      // stage band vignette
  c = mix(c, vec3(lum(c)), desat);                                       // saturation (#808080)
  c = mix(c, c * tint, tintA);                                           // multiply
  c = mix(c, setLum(hue, lum(c)), hueA);                                 // color
  c = mix(c, 1.0 - (1.0 - c) * (1.0 - scr), scrA);                       // screen
  float yb = css.y - p.y; if (mod(yb, scanGap) < 1.0) c *= 1.0 - scanA;  // repeating-linear-gradient(0deg): 1px line every gap, from the bottom
  c = mix(c, vigCol, vigA * ellipseT(p, css * 0.5, vigStop));            // CCTV frame vignette
  gl_FragColor = vec4(c, 1.0);
}`;

export const CctvPostGL: React.FC<{ w: number; h: number; bandVignette: number }> = ({ w, h, bandVignette }) => {
  const gl = useThree((s) => s.gl), dbs = useMemo(() => gl.getDrawingBufferSize(new THREE.Vector2()), [gl, w, h]);
  const tex = useMemo(() => new THREE.FramebufferTexture(dbs.x, dbs.y), [dbs.x, dbs.y]);
  const { post, mat } = useMemo(() => {
    const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { src: { value: null }, size: { value: new THREE.Vector2() }, css: { value: new THREE.Vector2() },
        bandVig: { value: 0 }, bandVigCol: { value: rgb("#28180C") },
        desat: { value: CCTV.desat }, tint: { value: rgb(CCTV.tint) }, tintA: { value: CCTV.tintA }, hue: { value: rgb(CCTV.color) }, hueA: { value: CCTV.colorA },
        scr: { value: rgb(CCTV.screen) }, scrA: { value: CCTV.screenA }, scanA: { value: CCTV.scanA }, scanGap: { value: CCTV.scanGap },
        vigCol: { value: rgb(CCTV.vigColor) }, vigA: { value: CCTV.vigA }, vigStop: { value: CCTV.vigStop } } });
    const post = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; post.add(m);
    return { post, mat };
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  useEffect(() => () => { mat.dispose(); post.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }, [post, mat]);
  mat.uniforms.src.value = tex; mat.uniforms.size.value.set(dbs.x, dbs.y); mat.uniforms.css.value.set(w, h); mat.uniforms.bandVig.value = bandVignette;
  // priority 1: R3F skips its own render while this subscriber exists, so this owns the frame (scene -> copy -> grade quad)
  useFrame(({ gl: r, scene, camera }) => {
    if (scene.userData.look2) scene.userData.look2(); else r.render(scene, camera); r.copyFramebufferToTexture(tex); // look2: post2.tsx draws the picture first
    const ac = r.autoClear; r.autoClear = false; r.render(post, camera); r.autoClear = ac;
  }, 1);
  return null;
};
