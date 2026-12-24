// Look v2 on the ground: feet that stay on their spot in the 3D world while the flat card moves and turns, and the soft double shadow under a figure.
import * as THREE from "three";
import type { LegPose, P2 } from "../rig2d";
import type { PathKey } from "../performance";
import { pathAt } from "../performance";
import type { V3 } from "../runtime";

// ---------- walking ----------
export const STRIDE2 = 1.72, PLANT = 0.56, HEEL = (15 * Math.PI) / 180; // two steps = 1.72 leg lengths; a foot stands for 56 % of them
const fr = (x: number) => x - Math.floor(x), sm = (u: number) => u * u * (3 - 2 * u);
/** metres walked along the path until t */
export const walked = (path: PathKey[], t: number) => { const t0 = path[0].t; if (t <= t0) return 0; const n = Math.max(1, Math.ceil((t - t0) * 60)); let s = 0, p = pathAt(path, t0); for (let i = 1; i <= n; i++) { const q = pathAt(path, t0 + ((t - t0) * i) / n); s += Math.hypot(q[0] - p[0], q[2] - p[2]); p = q; } return s; };
export type Foot2 = { along: number /* m in front of the body */; lift: number /* m */; pitch: number /* rad, + toe up */; down: boolean };
/** one foot after s metres. leg = leg length (m), half = 0 or 0.5 for the other leg */
export const footAt = (s: number, leg: number, half: 0 | 0.5): Foot2 => { const st = STRIDE2 * leg, ph = s / st + half, n = Math.floor(ph), c = ph - n, spot = (i: number) => (i - half + PLANT / 2) * st; // a planted foot is under the body in the middle of its stand
  if (c < PLANT) { const u = c / PLANT; return { along: spot(n) - s, lift: 0, pitch: u < 0.12 ? HEEL * (1 - u / 0.12) : 0, down: true }; }
  const u = (c - PLANT) / (1 - PLANT); return { along: spot(n) + (spot(n + 1) - spot(n)) * sm(u) - s, lift: (Math.sin(Math.PI * Math.pow(u, 0.85)) * 0.085 * leg) / 0.63, pitch: u < 0.4 ? -HEEL * Math.sin((Math.PI * u) / 0.4) : HEEL * sm((u - 0.4) / 0.6), down: false }; };
/** where a point of the world lies on a card at `at` that turns to the camera: x to the right on the card, y up (m) */
export const onCard = (P: V3, at: V3, cam: V3): P2 => { const yaw = Math.atan2(cam[0] - at[0], cam[2] - at[2]), n: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], r: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], d: V3 = [P[0] - cam[0], P[1] - cam[1], P[2] - cam[2]], den = d[0] * n[0] + d[2] * n[2], k = Math.abs(den) < 1e-4 ? 1 : ((at[0] - cam[0]) * n[0] + (at[2] - cam[2]) * n[2]) / den, q: V3 = [cam[0] + d[0] * k - at[0], cam[1] + d[1] * k - at[1], cam[2] + d[2] * k - at[2]]; return [q[0] * r[0] + q[2] * r[2], q[1]]; };
/** both legs of a walk, planted in the world and looked at through the card. H = figure height (m), leg = leg length in H, front = the rig draws a front view (it shrinks x there) */
export const plantedLegs = (path: PathKey[], t: number, o: { H: number; leg: number; facing: 1 | -1; cam: V3; ground: number; front?: boolean; hips?: number }): { near: LegPose; far: LegPose; down: [boolean, boolean] } => {
  const p = pathAt(path, t), a = pathAt(path, t - 1 / 60), b = pathAt(path, t + 1 / 60), v = [b[0] - a[0], b[2] - a[2]], L = Math.hypot(v[0], v[1]), dir = L > 1e-6 ? [v[0] / L, v[1] / L] : [o.facing, 0], s = walked(path, t), m = o.leg * o.H, at: V3 = [p[0], p[1] + o.ground, p[2]];
  const leg = (half: 0 | 0.5): [LegPose, boolean] => { const f = footAt(s, m, half), side = (half ? -1 : 1) * (o.hips ?? 0) * o.H, q = onCard([at[0] + dir[0] * f.along - dir[1] * side, at[1] + f.lift, at[2] + dir[1] * f.along + dir[0] * side], at, o.cam); return [{ foot: [((o.facing * q[0]) / o.H) / (o.front ? 0.25 : 1), q[1] / o.H], pitch: f.pitch }, f.down]; };
  const [near, d0] = leg(0), [far, d1] = leg(0.5); return { near, far, down: [d0, d1] }; };
export const frac2 = fr;

// ---------- shadow under a figure ----------
/** length of the capsule on the ground for a figure of height h: a low sun stretches it, never more than 1.1 h */
export const capsuleLen = (h: number, dir: [number, number]) => Math.min(1.1, 0.42 * Math.hypot(dir[0], dir[1])) * h;
const vert = `varying vec2 q; void main(){ q = (modelMatrix * vec4(position, 1.0)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const frag = `uniform vec2 a, b, r; uniform float rad, op, smudge; uniform vec2 sm; uniform vec3 col; varying vec2 q;
void main(){ vec2 d = b - a; float h = clamp(dot(q - a, d) / max(dot(d, d), 1e-5), 0.0, 1.0), w = rad * (1.0 + 0.55 * h), k = length(q - a - d * h) / w;
  float body = (1.0 - smoothstep(0.35, 1.0, k)) * (1.0 - 0.72 * h); vec2 e = q - a; vec2 s = vec2(dot(e, r) / sm.x, dot(e, vec2(-r.y, r.x)) / sm.y); float shoe = 1.0 - smoothstep(0.25, 1.0, length(s));
  gl_FragColor = vec4(col, 1.0 - (1.0 - body * op) * (1.0 - shoe * smudge)); }`;
/** one quad for both: the soft capsule along the sun and the dark smudge under the shoes (0.42 h x 0.17 h) */
export const groundMat = () => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { a: { value: new THREE.Vector2() }, b: { value: new THREE.Vector2() }, r: { value: new THREE.Vector2(1, 0) }, rad: { value: 0.2 }, op: { value: 0.5 }, smudge: { value: 0.75 }, sm: { value: new THREE.Vector2(0.21, 0.085) }, col: { value: new THREE.Color("#1E1830") } } });
/** p = feet, floor = height of the ground, h = figure height, right = card's right on the ground, lift = how high the feet are */
export const setGround = (m: THREE.ShaderMaterial, mesh: THREE.Mesh, o: { p: V3; floor: number; h: number; dir: [number, number]; right: [number, number]; op: number; lift: number; ws: number }) => { const L = capsuleLen(o.h, o.dir), n = Math.hypot(o.dir[0], o.dir[1]) || 1, ax = o.p[0] + o.dir[0] * o.lift, az = o.p[2] + o.dir[1] * o.lift, bx = ax + (o.dir[0] / n) * L, bz = az + (o.dir[1] / n) * L, u = m.uniforms, k = Math.max(0.3, 1 - o.lift * 0.8);
  u.a.value.set(ax, az); u.b.value.set(bx, bz); u.r.value.set(...o.right); u.rad.value = 0.16 * o.h * o.ws; u.op.value = o.op * k; u.smudge.value = 0.78 * Math.max(0, 1 - o.lift * 2.2); u.sm.value.set(0.21 * o.h * o.ws, 0.085 * o.h * o.ws); u.sm.value.multiplyScalar(1.15);
  const R = 0.3 * o.h * o.ws; mesh.position.set((ax + bx) / 2, o.floor + 0.007, (az + bz) / 2); mesh.scale.set(Math.abs(bx - ax) + 2 * R, 1, Math.abs(bz - az) + 2 * R); };
