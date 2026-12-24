// Hybrid25D camera flow 3, picture half (flow3.ts is the camera half). Opt-in: mounted only while a shot has a `smear` window or a `passby3` item.
//   SmearGL   motion blur of a fast camera: the picture is smeared along the way the camera really goes (pan, tilt, slide, zoom, roll), sharp again as soon as it slows down
//   passby3   something dark and out of focus that passes right in front of the lens and hides the cut
import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import type { CamKey, CamTrack } from "./runtime";
import { camAt, orient } from "./runtime";
import { registerItem } from "./registry";
import type { ItemProps } from "./registry";

const vert = `varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// a point of the picture is put on a plane at the look distance and looked at by the camera half a frame earlier and half a frame later: the way between the two is the smear
const frag = `
uniform sampler2D src; uniform mat3 h0, h1; uniform float amt, wide; varying vec2 q;
void main(){ vec3 a = h0 * vec3(q, 1.0), b = h1 * vec3(q, 1.0); vec2 d = (a.xy / max(a.z, 1e-3) - b.xy / max(b.z, 1e-3)) * 0.5 * amt; float l = length(d); if (l > 0.3) { d *= 0.3 / l; l = 0.3; }
  float n = clamp(ceil(l * wide / 3.0), 1.0, 64.0), j = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) * min(1.0, n - 1.0); vec2 c = q * 0.5 + 0.5; vec3 s = vec3(0.0);
  for (float i = 0.0; i < n; i++) s += texture2D(src, clamp(c + d * ((i + 0.5 + j) / n - 0.5), vec2(0.001), vec2(0.999))).rgb;
  gl_FragColor = vec4(s / n, 1.0); }`;
const cams = [0, 1, 2].map(() => new THREE.PerspectiveCamera());
const basis = (i: number, k: CamKey, asp: number) => { const c = cams[i]; orient(c, k); const e = c.matrixWorld.elements, ty = Math.tan((k.fov * Math.PI) / 360); return { r: new THREE.Vector3(e[0], e[1], e[2]), u: new THREE.Vector3(e[4], e[5], e[6]), f: new THREE.Vector3(-e[8], -e[9], -e[10]), p: new THREE.Vector3(...k.pos), tx: ty * asp, ty }; };
type B = ReturnType<typeof basis>;
const homography = (m: B, D: number, o: B, out: THREE.Matrix3) => { const cx = m.r.clone().multiplyScalar(m.tx * D), cy = m.u.clone().multiplyScalar(m.ty * D), c1 = m.f.clone().multiplyScalar(D).add(m.p).sub(o.p), row = (v: THREE.Vector3, s: number) => [cx.dot(v) / s, cy.dot(v) / s, c1.dot(v) / s] as const, a = row(o.r, o.tx), b = row(o.u, o.ty), c = row(o.f, 1); return out.set(...a, ...b, ...c); };

/** how strong the smear is at t (0 = none): the strongest window wins */
export const smearAt = (c: CamTrack | null | undefined, t: number) => (c?.smear ?? []).reduce((m, s) => (t >= s.t0 - 1e-4 && t <= s.t1 + 1e-4 ? Math.max(m, s.k) : m), 0);
export const SmearGL: React.FC<{ cam: CamTrack; t: number; dur: number; asp: number }> = ({ cam, t, dur, asp }) => {
  const gl = useThree((s) => s.gl), size = useThree((s) => s.size), dbs = useMemo(() => gl.getDrawingBufferSize(new THREE.Vector2()), [gl, size.width, size.height]), tex = useMemo(() => new THREE.FramebufferTexture(dbs.x, dbs.y), [dbs.x, dbs.y]);
  const { post, mat } = useMemo(() => { const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { src: { value: null }, h0: { value: new THREE.Matrix3() }, h1: { value: new THREE.Matrix3() }, amt: { value: 0 }, wide: { value: 1 } } }), post = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); m.frustumCulled = false; post.add(m); return { post, mat }; }, []);
  useEffect(() => () => tex.dispose(), [tex]); useEffect(() => () => { mat.dispose(); post.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }, [post, mat]);
  const half = 0.5 / 30, ta = Math.max(0, t - half), tb = Math.min(dur, t + half), k = camAt(cam, t, dur), m = basis(0, k, asp), D = Math.hypot(k.look[0] - k.pos[0], k.look[1] - k.pos[1], k.look[2] - k.pos[2]) || 1, u = mat.uniforms;
  homography(m, D, basis(1, camAt(cam, ta, dur), asp), u.h0.value); homography(m, D, basis(2, camAt(cam, tb, dur), asp), u.h1.value); u.amt.value = (smearAt(cam, t) / 30) / Math.max(1e-3, tb - ta); u.src.value = tex; u.wide.value = dbs.x / 2;
  useFrame(({ gl: r, scene, camera }) => { if (scene.userData.look2) scene.userData.look2(); else r.render(scene, camera); if (u.amt.value <= 0) return; r.copyFramebufferToTexture(tex); const ac = r.autoClear; r.autoClear = false; r.render(post, camera); r.autoClear = ac; }, 1);
  return null;
};

// ---------- something passes the lens ----------
const TEX = new Map<string, THREE.CanvasTexture>();
/** white shape with soft (out of focus) sides on nothing; the colour comes from the material. The middle 64 % is closed from top to bottom, so it hides the whole picture at the cut */
const passTex = (what: string) => { const hit = TEX.get(what); if (hit) return hit; const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const c = cv.getContext("2d")!, soft = what === "wall" ? 0.05 : what === "door" ? 0.04 : 0.09;
  const g = c.createLinearGradient(0, 0, 512, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(soft * 0.5, "rgba(255,255,255,0.45)"); g.addColorStop(soft, "#fff"); g.addColorStop(1 - soft, "#fff"); g.addColorStop(1 - soft * 0.5, "rgba(255,255,255,0.45)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 512, 256);
  const shade = (x: number, w: number, a: number) => { const s = c.createLinearGradient(x, 0, x + w, 0); s.addColorStop(0, "rgba(0,0,0,0)"); s.addColorStop(0.5, `rgba(0,0,0,${a})`); s.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = s; c.fillRect(x, 0, w, 256); }; c.globalCompositeOperation = "source-atop"; shade(0, 180, 0.35); shade(360, 150, 0.5);
  if (what === "door") { c.fillStyle = "rgba(0,0,0,0.28)"; for (const y of [18, 140]) { c.fillRect(110, y, 130, 98); c.fillRect(272, y, 130, 98); } }
  if (what === "person") { c.globalCompositeOperation = "destination-out"; for (const s of [0, 1]) { const x = s ? 512 : 0, d = s ? -1 : 1, h = c.createRadialGradient(x, 0, 30, x, 0, 96); h.addColorStop(0, "#000"); h.addColorStop(0.7, "#000"); h.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = h; c.fillRect(s ? 400 : 0, 0, 112, 120); void d; } } // round shoulders
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; TEX.set(what, t); return t; };
const COL: Record<string, string> = { pillar: "#3A3029", wall: "#4A3D33", door: "#5A3F2B", person: "#2B2A33" };
/** half width of the thing in half picture widths, and where its middle is at t: 0 = middle of the picture */
export const PASS = { half: 1.62, at: (t: number, tc: number, frames: number, dir: number) => (-dir * (t - tc) * 30 * 2 * 2.62) / frames };
const Pass: React.FC<ItemProps> = ({ it, t, tint }) => { const g = useRef<THREE.Group>(null), what = (it.what as string) ?? "pillar", x = PASS.at(t, it.tc as number, (it.frames as number) ?? 9, (it.dir as number) ?? 1), col = useMemo(() => new THREE.Color((it.col as string) ?? COL[what] ?? COL.pillar).multiply(new THREE.Color(tint)), [it.col, what, tint]), on = Math.abs(x) < 1 + PASS.half;
  useFrame(({ camera }) => { const c = camera as THREE.PerspectiveCamera, o = g.current; if (!o) return; const d = 0.3, hy = d * Math.tan((c.fov * Math.PI) / 360), hx = hy * c.aspect; o.quaternion.copy(c.quaternion); o.position.set(x * hx, 0, -d).applyQuaternion(c.quaternion).add(c.position); o.scale.set(hx * PASS.half * 2, hy * 2.1, 1); });
  return on ? <group ref={g}><mesh renderOrder={9000} frustumCulled={false}><planeGeometry args={[1, 1]} /><meshBasicMaterial map={passTex(what)} color={col} transparent depthTest={false} depthWrite={false} toneMapped={false} fog={false} /></mesh></group> : null; };
registerItem("passby3", Pass);
