// v7 props (flood-basement video). Logged in rules/ACTION-LIBRARY.md.
// Suburban house with a real basement window + snap-in-half/sink, sandbags, generator pump, tube/hose, water volumes,
// rain sheets, lightning, picket fence, swim ring, giant fist, crushable plastic bottle, carpet roll, basement room with
// bendable walls, soil cross-section with wet front + pressure arrows.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { Box, Cyl, Ball, Surface, INK } from "./toon";
import { V3, lerp, clamp } from "./kit";
import { Extrude, Arrow3D } from "./extra";
import { SPlane, GlowS, Ring, staticTex } from "./extra2";

const PI = Math.PI;
const ramp = (() => { const d = new Uint8Array([90, 170, 255]); const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- tube along a path (garden hose, discharge hose, water jet) ---------- */
// pts = control points (Catmull-Rom); ink = outline thickness (BackSide shell); o < 1 -> translucent (water)
export const Tube: React.FC<{ pts: V3[]; r: number; color: string; ink?: number; o?: number; seg?: number; additive?: boolean }> = ({ pts, r, color, ink = 0.035, o = 1, seg = 48, additive }) => {
  const key = pts.map((p) => p.map((v) => v.toFixed(3)).join(",")).join(";");
  const { g, gi } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return { g: new THREE.TubeGeometry(curve, seg, r, 8, false), gi: ink > 0 ? new THREE.TubeGeometry(curve, seg, r + ink, 8, false) : null };
  }, [key, r, ink, seg]);
  return (<>
    <mesh geometry={g}>{o < 1 ? <meshBasicMaterial color={color} transparent opacity={o} depthWrite={false} blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending} /> : <meshToonMaterial color={color} gradientMap={ramp} />}</mesh>
    {gi ? <mesh geometry={gi}><meshBasicMaterial color={INK} side={THREE.BackSide} transparent={o < 1} opacity={o < 1 ? o * 0.6 : 1} /></mesh> : null}
  </>);
};
// parabolic water jet from a (with velocity v) sampled n points until it reaches floor y
export const jetPts = (a: V3, v: V3, g: number, floor: number, n = 10): V3[] => {
  const tl = (v[1] + Math.sqrt(v[1] * v[1] + 2 * g * Math.max(0, a[1] - floor))) / g;
  return Array.from({ length: n + 1 }, (_, i) => { const q = (i / n) * tl; return [a[0] + v[0] * q, a[1] + v[1] * q - 0.5 * g * q * q, a[2] + v[2] * q] as V3; });
};

/* ---------- water: translucent volume with a lighter rippled top ---------- */
const rippleTex = (col: string) => staticTex("ripple" + col, [256, 256], (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 5; c.lineCap = "round"; for (let i = 0; i < 26; i++) { const x = hsh(i) * W, y = hsh(i + 50) * H, L = 18 + hsh(i + 9) * 40; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - 7, x + L, y); c.stroke(); } });
export const WaterBox: React.FC<{ p: V3; s: V3; color?: string; top?: string; o?: number; t?: number; rep?: number }> = ({ p, s, color = "#2f8fff", top = "#6fc4ff", o = 0.62, t = 0, rep = 2.5 }) => {
  const tex = useMemo(() => { const b = rippleTex(top).clone(); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.needsUpdate = true; return b; }, [top]);
  tex.repeat.set(s[0] / rep, s[2] / rep); tex.offset.set((t * 0.05) % 1, (t * 0.03) % 1);
  if (s[1] <= 0.005) return null;
  return (<group position={p}>
    <mesh position={[0, s[1] / 2, 0]}><boxGeometry args={[s[0], s[1], s[2]]} /><meshBasicMaterial color={color} transparent opacity={o} depthWrite={false} /></mesh>
    <mesh position={[0, s[1] + 0.005, 0]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[s[0], s[2]]} /><meshBasicMaterial map={tex} transparent opacity={Math.min(1, o + 0.25)} depthWrite={false} /></mesh>
  </group>);
};
// big flat flood sheet (opaque-ish), x from x0 to x1
export const FloodSheet: React.FC<{ y: number; x0: number; x1: number; z0: number; z1: number; t: number; color?: string; o?: number }> = ({ y, x0, x1, z0, z1, t, color = "#3a5a9a", o = 0.9 }) => {
  const w = x1 - x0, d = z1 - z0; const tex = useMemo(() => { const b = rippleTex(color).clone(); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.needsUpdate = true; return b; }, [color]);
  tex.repeat.set(Math.max(0.1, w / 4), d / 4); tex.offset.set((t * 0.08) % 1, (t * 0.05) % 1);
  if (w <= 0.01) return null;
  return <mesh position={[(x0 + x1) / 2, y, (z0 + z1) / 2]} rotation={[-PI / 2, 0, 0]}><planeGeometry args={[w, d]} /><meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} /></mesh>;
};

/* ---------- rain: scrolling streak sheets facing the camera ---------- */
export const Rain: React.FC<{ t: number; c: V3; s: [number, number]; o?: number; speed?: number; layers?: number; color?: string }> = ({ t, c, s, o = 0.5, speed = 3.2, layers = 3, color = "rgba(210,230,255,1)" }) => {
  const { camera } = useThree();
  const texs = useMemo(() => Array.from({ length: layers }, (_, L) => { const b = staticTex("rain" + color + L, [256, 512], (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = color; g.lineCap = "round"; for (let i = 0; i < 60; i++) { const x = hsh(i + L * 100) * W, y = hsh(i + 7 + L * 100) * H, l = 26 + hsh(i + 3) * 40; g.lineWidth = 1.5 + hsh(i + 11) * 2; g.globalAlpha = 0.4 + hsh(i + 5) * 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.18, y + l); g.stroke(); } }).clone(); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.needsUpdate = true; return b; }), [layers, color]);
  const ref = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => { if (ref.current) ref.current.quaternion.copy(camera.quaternion); });
  if (o <= 0.01) return null;
  return (<group ref={ref} position={c}>{texs.map((tx, L) => { tx.repeat.set(s[0] / (6 + L * 2), s[1] / (8 + L * 3)); tx.offset.set(L * 0.31, (t * speed * (1 + L * 0.35)) % 1); return <mesh key={L} position={[0, 0, -L * 2.5]}><planeGeometry args={s} /><meshBasicMaterial map={tx} transparent opacity={o * (1 - L * 0.22)} depthWrite={false} /></mesh>; })}</group>);
};

/* ---------- lightning bolt (static jagged sprite) ---------- */
export const Bolt: React.FC<{ p: V3; h: number; o: number; seed?: number }> = ({ p, h, o, seed = 1 }) => o <= 0.01 ? null : (
  <SPlane k={"bolt" + seed} p={p} s={[h * 0.45, h]} px={[128, 288]} additive o={o} face draw={(c, W, H) => { c.clearRect(0, 0, W, H); const pts: [number, number][] = [[W * 0.5, 0]]; let x = W * 0.5; for (let i = 1; i <= 9; i++) { x += (hsh(i * 7 + seed) - 0.5) * W * 0.45; x = Math.min(W * 0.85, Math.max(W * 0.15, x)); pts.push([x, (i / 9) * H]); } for (const [lw, col] of [[18, "rgba(150,180,255,.35)"], [8, "rgba(210,225,255,.9)"], [3, "#ffffff"]] as [number, string][]) { c.strokeStyle = col; c.lineWidth = lw; c.lineJoin = "round"; c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); } }} />
);

/* ---------- picket fence along local x (length L), height h ---------- */
export const Fence: React.FC<{ p: V3; L: number; h?: number; rotY?: number; color?: string; gap?: number }> = ({ p, L, h = 1.9, rotY = 0, color = "#f7f2e6", gap = 0.42 }) => {
  const n = Math.floor(L / gap);
  return (<group position={p} rotation={[0, rotY, 0]}>
    {[0.45, h - 0.4].map((y) => <Box key={y} p={[0, y, -0.06]} s={[L, 0.14, 0.06]} color={color} line={2} />)}
    {Array.from({ length: n }, (_, i) => <Extrude key={i} p={[-L / 2 + gap / 2 + i * gap, 0, 0]} depth={0.06} color={color} line={2} pts={[[-0.12, 0.02], [0.12, 0.02], [0.12, h - 0.12], [0, h], [-0.12, h - 0.12]]} />)}
  </group>);
};

/* ---------- sandbags ---------- */
export const Sandbag: React.FC<{ p: V3; yaw?: number; color?: string; s?: number }> = ({ p, yaw = 0, color = "#c9a66b", s = 1 }) => (
  <group position={p} rotation={[0, yaw, 0]} scale={s}><Ball p={[0, 0, 0]} r={0.44} s={[1, 0.42, 0.62]} color={color} ink={0.035} /><Box p={[0.36, 0.0, 0]} s={[0.04, 0.12, 0.3]} color="#8a6a3a" line={1} /></group>
);
// wall of staggered bags from a to b (x,z), rows high; bag length 0.8, height 0.34
export const SandbagWall: React.FC<{ a: [number, number]; b: [number, number]; rows?: number; y0?: number; color?: string; fall?: number }> = ({ a, b, rows = 4, y0 = 0, color = "#c9a66b", fall = 0 }) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 0.8)), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  const items: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) for (let i = 0; i < n - (r % 2); i++) {
    const u = (i + 0.5 + (r % 2) * 0.5) / n; const k = r * 100 + i;
    const sl = fall * (r + 1) / rows; // slump: upper rows slide off
    const x = lerp(a[0], b[0], u) + Math.sin(k) * 0.04, z = lerp(a[1], b[1], u) + Math.cos(k * 1.3) * 0.05 + sl * (0.6 + hsh(k) * 0.8);
    items.push(<Sandbag key={k} p={[x, y0 + 0.17 + r * 0.32 * (1 - sl * 0.7), z]} yaw={yaw + (hsh(k) - 0.5) * 0.12 + sl * (hsh(k + 3) - 0.5)} color={k % 3 ? color : "#bf9a5e"} />);
  }
  return <>{items}</>;
};

/* ---------- generator + pump (heading +x). run 0..1 vibrates + puffs exhaust ---------- */
export const GenPump: React.FC<{ p: V3; yaw?: number; t: number; run?: number; s?: number; label?: string }> = ({ p, yaw = 0, t, run = 0, s = 1, label = "MEGA PUMP 9000" }) => {
  const vib = run * 0.012; const dx = Math.sin(t * 190) * vib, dy = Math.abs(Math.sin(t * 150)) * vib;
  return (<group position={p} rotation={[0, yaw, 0]} scale={s}>
    <group position={[dx, dy, 0]}>
      {/* tubular frame */}
      {[-1, 1].map((sx) => [-1, 1].map((sz) => <Cyl key={sx + "" + sz} p={[sx * 1.15, 1.0, sz * 0.75]} rt={0.07} h={2.0} color="#2b3350" line={2} />))}
      {[-1, 1].map((sz) => <Cyl key={"t" + sz} p={[0, 2.0, sz * 0.75]} rt={0.07} h={2.3} color="#2b3350" line={2} rot={[0, 0, PI / 2]} />)}
      <Box p={[0, 0.25, 0]} s={[2.5, 0.2, 1.7]} color="#2b3350" line={3} />
      <Box p={[-0.2, 1.05, 0]} s={[1.6, 1.3, 1.25]} color="#e5233a" />
      <Box p={[-0.2, 1.75, 0]} s={[1.4, 0.35, 1.1]} color="#ffc23a" line={3} />
      <Cyl p={[0.2, 2.02, 0.2]} rt={0.12} h={0.15} color="#1b1b2a" line={2} />
      <Box p={[0.85, 0.95, 0]} s={[0.5, 0.9, 1.0]} color="#3a4060" line={3} />
      {[0.7, 1.05, 1.3].map((y) => <Box key={y} p={[-0.2, y, 0.64]} s={[1.3, 0.05, 0.02]} color={INK} line={1} />)}
      <SPlane k={"gp" + label} p={[-0.2, 1.08, 0.635]} s={[1.3, 0.36]} px={[260, 72]} draw={(c, W, H) => { c.fillStyle = "#ffc23a"; c.fillRect(0, 0, W, H); c.strokeStyle = INK; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6); c.fillStyle = INK; c.font = "900 30px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W / 2, H / 2 + 2); }} />
      {/* pump volute + intake/outlet stubs */}
      <Cyl p={[1.55, 0.75, 0]} rt={0.42} h={0.5} color="#2f6bff" rot={[PI / 2, 0, 0]} />
      <Cyl p={[1.55, 1.25, 0]} rt={0.14} h={0.5} color="#2f6bff" line={2} />
      {/* exhaust */}
      <Cyl p={[-1.0, 2.1, -0.4]} rt={0.08} h={0.6} color="#6a6f80" line={2} />
      {[-1, 1].map((sz) => <Cyl key={"w" + sz} p={[-1.1, 0.3, sz * 0.95]} rt={0.3} h={0.15} color="#1b1b2a" line={2} rot={[PI / 2, 0, 0]} />)}
      {run > 0.05 ? <GlowS p={[0.85, 1.6, 0.55]} r={0.18} color="rgba(80,255,120,1)" o={0.9} /> : null}
    </group>
    {run > 0.05 ? Array.from({ length: 6 }, (_, i) => { const u = (t * 1.6 + i / 6) % 1; return <GlowS key={i} p={[-1.0 - u * 0.6, 2.5 + u * 1.6, -0.4 + Math.sin(i * 3) * 0.2 * u]} r={0.25 + u * 0.6} color="rgba(150,150,165,1)" o={0.55 * (1 - u) * run} />; }) : null}
  </group>);
};

/* ---------- swim ring (torus, stripes) ---------- */
export const SwimRing: React.FC<{ p: V3; rot?: V3; r?: number }> = ({ p, rot, r = 0.55 }) => (
  <group position={p} rotation={rot}>{[0, 1, 2, 3, 4, 5].map((i) => <group key={i} rotation={[0, 0, (i * PI) / 3]}><Ring p={[0, 0, 0]} r={r} tube={r * 0.36} color={i % 2 ? "#ffffff" : "#ff3b5c"} arc={PI / 3 + 0.01} /></group>)}</group>
);

/* ---------- rubber duck ---------- */
export const Duck: React.FC<{ p: V3; s?: number; yaw?: number }> = ({ p, s = 1, yaw = 0 }) => (
  <group position={p} scale={s} rotation={[0, yaw, 0]}><Ball p={[0, 0.2, 0]} r={0.26} s={[1.25, 0.85, 1]} color="#ffd23a" ink={0.03} /><Ball p={[0.18, 0.46, 0]} r={0.16} color="#ffd23a" ink={0.03} /><Box p={[0.36, 0.43, 0]} s={[0.12, 0.05, 0.12]} color="#ff8a1a" line={1} /><Ball p={[0.25, 0.52, 0.11]} r={0.025} color={INK} ink={0} /><Ball p={[0.25, 0.52, -0.11]} r={0.025} color={INK} ink={0} /></group>
);

/* ---------- cartoon giant fist (dark ink hand, matches puppet hands) pointing down; origin = bottom of knuckles ---------- */
export const Fist: React.FC<{ p: V3; s?: number; rot?: V3; color?: string; sleeve?: string }> = ({ p, s = 1, rot, color = "#4a5290", sleeve = "#e5483f" }) => (
  <group position={p} scale={s} rotation={rot}>
    <Ball p={[0, 0.8, -0.05]} r={0.8} s={[1.15, 0.95, 0.85]} color={color} ink={0.06} />
    {[-0.6, -0.2, 0.2, 0.6].map((x, i) => <Ball key={i} p={[x, 0.3, 0.38]} r={0.3} s={[1, 0.95, 1.05]} color={color} ink={0.05} />)}
    <Ball p={[-0.95, 0.7, 0.35]} r={0.3} s={[0.9, 1.5, 0.9]} color={color} ink={0.05} />
    <Cyl p={[0, 1.9, 0]} rt={0.55} rb={0.62} h={1.4} color={color} line={4} />
    <Cyl p={[0, 3.2, 0]} rt={0.78} rb={0.72} h={1.4} color={sleeve} line={4} />
    <Cyl p={[0, 2.55, 0]} rt={0.74} h={0.18} color="#ffffff" line={3} />
    <Ball p={[-0.3, 1.0, 0.62]} r={0.1} s={[1, 2.4, 0.4]} color="#8a92d0" ink={0} />
  </group>
);

/* ---------- plastic bottle (lathe). crush 0..1 squashes height + crumples the wall; fill 0..1 water inside ---------- */
export const Bottle: React.FC<{ p: V3; s?: number; crush?: number; fill?: number; rot?: V3 }> = ({ p, s = 1, crush = 0, fill = 0, rot }) => {
  const cq = Math.round(crush * 40) / 40;
  const { geo, shell } = useMemo(() => {
    const prof: [number, number][] = [[0, 0], [0.42, 0.02], [0.46, 0.15], [0.44, 0.5], [0.47, 0.8], [0.44, 1.1], [0.46, 1.4], [0.44, 1.7], [0.3, 2.05], [0.17, 2.25], [0.16, 2.4]];
    const mk = (pad: number) => { const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r + pad, y)), 28, 0, PI * 2); const pos = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); const a = Math.atan2(z, x); const v = y / 2.4; const body = clamp((v - 0.04) / 0.8) * clamp((0.9 - v) / 0.08); const wr = 1 - cq * body * (0.18 + 0.22 * Math.max(0, Math.sin(a * 5 + y * 7)) + 0.12 * Math.sin(a * 3 - y * 4)); const yy = y * (1 - cq * 0.45) + cq * body * 0.06 * Math.sin(a * 6); pos.setXYZ(i, x * wr * (1 + cq * 0.25 * (1 - body)), yy, z * wr * (1 + cq * 0.2)); } g.computeVertexNormals(); return g; };
    return { geo: mk(0), shell: mk(0.035) };
  }, [cq]);
  const H = 2.4 * (1 - cq * 0.45);
  return (<group position={p} scale={s} rotation={rot}>
    {fill > 0 ? <mesh position={[0, (fill * 1.75 * (1 - cq * 0.45)) / 2 + 0.03, 0]}><cylinderGeometry args={[0.4, 0.4, fill * 1.75 * (1 - cq * 0.45), 24]} /><meshBasicMaterial color="#2f8fff" transparent opacity={0.75} /></mesh> : null}
    <mesh geometry={geo}><meshToonMaterial color="#e4f6ff" gradientMap={ramp} transparent opacity={0.62} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={shell}><meshBasicMaterial color={INK} side={THREE.BackSide} /></mesh>
    <Cyl p={[0, H + 0.05, 0]} rt={0.19} h={0.2} color="#2f6bff" line={3} />
    <Ball p={[-0.22, H * 0.55, 0.3]} r={0.06} s={[1, 6, 1]} color="#ffffff" ink={0} />
  </group>);
};

/* ---------- carpet roll (axis along local x) ---------- */
export const CarpetRoll: React.FC<{ p: V3; rot?: V3; L?: number; r?: number; color?: string }> = ({ p, rot, L = 2.4, r = 0.32, color = "#c0263e" }) => (
  <group position={p} rotation={rot}>
    <Cyl p={[0, 0, 0]} rt={r} h={L} color={color} line={3} rot={[0, 0, PI / 2]} />
    {[-1, 1].map((sd) => <SPlane key={sd} k={"carpetEnd" + color} p={[sd * (L / 2 + 0.01), 0, 0]} rot={[0, sd * PI / 2, 0]} s={[r * 2, r * 2]} px={[128, 128]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = color; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 2, 0, PI * 2); c.fill(); c.strokeStyle = "#ffd36a"; c.lineWidth = 5; c.beginPath(); for (let a = 0; a < PI * 8; a += 0.1) { const rr = (a / (PI * 8)) * (W / 2 - 6); c.lineTo(W / 2 + Math.cos(a) * rr, H / 2 + Math.sin(a) * rr); } c.stroke(); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 3, 0, PI * 2); c.stroke(); }} />)}
    {[-0.6, 0.6].map((x) => <Box key={x} p={[x * L * 0.5, 0, 0]} s={[0.08, r * 2.1, r * 2.1]} color="#ffd36a" line={1} />)}
  </group>
);

/* ---------- suburban house, front faces +z. basement window at (bx, FND/2) on the foundation ----------
   win = basement window open 0..1 (pane swings out from its top hinge); split = snap-in-half angle 0..1; crack 0..1 grows a crack
   down the middle; sink = how far it caved into the ground; lit = night windows. */
export const FND = 0.95;
export const House: React.FC<{ p: V3; w?: number; d?: number; H?: number; color?: string; roof?: string; trim?: string; door?: string; bx?: number; win?: number; split?: number; crack?: number; sink?: number; lit?: number; yaw?: number; seed?: number }> = ({ p, w = 9, d = 7, H = 5.2, color = "#7fb8e8", roof = "#3a3f6a", trim = "#f7f2e6", door = "#e5233a", bx = -2.0, win = 0, split = 0, crack = 0, sink = 0, lit = 0, yaw = 0, seed = 1 }) => {
  const rh = w * 0.36, ang = Math.atan2(rh, w / 2 + 0.45), L = Math.hypot(w / 2 + 0.55, rh + 0.35);
  const glass = lit > 0.5 ? "#ffd770" : "#9fd4ff";
  const half = (sd: -1 | 1) => {
    const cx = (sd * w) / 4;
    return (<>
      <Box p={[cx, FND / 2, 0]} s={[w / 2 + 0.1, FND, d + 0.1]} color="#b9b4aa" line={3} />
      <Box p={[cx, FND + H / 2, 0]} s={[w / 2, H, d]} color={color} />
      <Surface p={[cx, FND + H / 2, d / 2 + 0.012]} s={[w / 2 - 0.02, H]} kind="plank" a={color} b={color} unit={1.1} />
      <Extrude p={[0, FND + H, 0]} depth={d - 0.02} color={color} line={3} pts={sd < 0 ? [[-w / 2, 0], [0, 0], [0, rh]] : [[0, 0], [w / 2, 0], [0, rh]]} />
      <Box p={[sd * (w / 4 + 0.05), FND + H + rh / 2 + 0.05, 0]} s={[L, 0.24, d + 0.7]} rot={[0, 0, -sd * ang]} color={roof} />
      <Box p={[cx, FND + H + 0.05, d / 2 + 0.2]} s={[w / 2 + 0.3, 0.16, 0.25]} color={trim} line={2} />
      {/* attic round window */}
      <Box p={[sd * 0.45, FND + H + rh * 0.42, d / 2 + 0.02]} s={[0.8, 0.9, 0.08]} color={glass} line={3} />
    </>);
  };
  const lx = -w * 0.22, dx = w * 0.2;
  const leftStuff = (<>
    {/* basement window (on the foundation) */}
    <Box p={[bx, FND * 0.48, d / 2 + 0.06]} s={[1.15, 0.6, 0.06]} color={trim} line={3} />
    <Box p={[bx, FND * 0.48, d / 2 + 0.09]} s={[0.95, 0.44, 0.02]} color="#0e1428" line={1} />
    <group position={[bx, FND * 0.48 + 0.22, d / 2 + 0.12]} rotation={[-win * 1.15, 0, 0]}><Box p={[0, -0.22, 0]} s={[0.95, 0.44, 0.05]} color="#bfe6ff" line={3} /><Box p={[0, -0.22, 0.03]} s={[0.04, 0.44, 0.02]} color={trim} line={1} /></group>
    {/* living room window */}
    <Box p={[lx, FND + 2.6, d / 2 + 0.05]} s={[2.1, 2.2, 0.08]} color={glass} line={4} />
    <Box p={[lx, FND + 2.6, d / 2 + 0.1]} s={[0.08, 2.2, 0.04]} color={trim} line={1} /><Box p={[lx, FND + 2.6, d / 2 + 0.1]} s={[2.1, 0.08, 0.04]} color={trim} line={1} />
    <Box p={[lx, FND + 1.42, d / 2 + 0.2]} s={[2.4, 0.14, 0.32]} color={trim} line={2} />
    {[-1, 1].map((sd) => <Box key={sd} p={[lx + sd * 1.35, FND + 2.6, d / 2 + 0.08]} s={[0.5, 2.3, 0.06]} color={roof} line={2} />)}
    <Box p={[-w / 2 + 0.15, (FND + H) / 2, d / 2 + 0.12]} s={[0.14, FND + H, 0.14]} color={trim} line={2} />
  </>);
  const rightStuff = (<>
    {/* front door (DOOR_H 4.2) + porch */}
    <Box p={[dx, FND + 2.1, d / 2 + 0.06]} s={[1.9, 4.2, 0.1]} color={door} line={4} />
    <Box p={[dx, FND + 4.35, d / 2 + 0.07]} s={[2.3, 0.22, 0.14]} color={trim} line={2} />
    {[-1, 1].map((sd) => <Box key={sd} p={[dx + sd * 1.07, FND + 2.1, d / 2 + 0.07]} s={[0.2, 4.3, 0.12]} color={trim} line={2} />)}
    <Ball p={[dx + 0.65, FND + 2.0, d / 2 + 0.16]} r={0.09} color="#ffc23a" ink={0.02} />
    <Box p={[dx, FND + 3.4, d / 2 + 0.12]} s={[0.9, 0.5, 0.03]} color={glass} line={2} />
    <Box p={[dx, FND * 0.33, d / 2 + 0.75]} s={[2.6, FND * 0.66, 1.4]} color="#d8d2c4" line={3} />
    <Box p={[dx, FND * 0.82, d / 2 + 0.35]} s={[2.6, 0.3, 0.7]} color="#d8d2c4" line={2} />
    <Box p={[w / 2 - 0.75, FND + 2.6, d / 2 + 0.05]} s={[0.8, 1.9, 0.08]} color={glass} line={3} />
    <Box p={[w * 0.22, FND + H + rh * 0.62, -0.9]} s={[0.7, 1.8, 0.7]} color="#b2513a" />
    <Box p={[dx + 1.55, FND + 3.2, d / 2 + 0.06]} s={[0.45, 0.32, 0.05]} color="#ffc23a" line={1} />
  </>);
  if (split <= 0 && crack <= 0 && sink <= 0) return <group position={p} rotation={[0, yaw, 0]}>{half(-1)}{half(1)}{leftStuff}{rightStuff}</group>;
  const a = split * 0.42;
  return (<group position={[p[0], p[1] - sink, p[2]]} rotation={[0, yaw, 0]}>
    <group position={[-split * 0.2, 0, 0]} rotation={[0, 0, a]}>{half(-1)}{leftStuff}</group>
    <group position={[split * 0.2, 0, 0]} rotation={[0, 0, -a * 0.85]}>{half(1)}{rightStuff}</group>
    {crack > 0 && split < 0.05 ? <SPlane k={"crack" + seed} p={[0, (FND + H + rh) * (1 - crack / 2), d / 2 + 0.03]} s={[0.9, (FND + H + rh) * crack]} px={[64, 512]} draw={(c, W, Hh) => { c.clearRect(0, 0, W, Hh); c.strokeStyle = INK; c.lineWidth = 7; c.lineJoin = "round"; c.beginPath(); for (let i = 0; i <= 14; i++) c.lineTo(W / 2 + (hsh(i + seed * 9) - 0.5) * W * 0.7, (i / 14) * Hh); c.stroke(); }} /> : null}
  </group>);
};

/* ---------- basement room interior: floor y=0, back wall z=-D/2, ceiling CH. bend 0..1 bows the back + side walls inward ---------- */
export const BasementRoom: React.FC<{ W?: number; D?: number; CH?: number; t: number; bend?: number; wall?: [string, string]; floor?: "concrete" | "carpet"; win?: number; children?: React.ReactNode; cracks?: number }> = ({ W = 11, D = 9, CH = 3.3, t, bend = 0, wall = ["#9aa3b8", "#8a93a8"], floor = "concrete", win = 0, children, cracks = 0 }) => {
  const N = 14; const bz = -D / 2;
  const strip = (i: number) => { const u = (i + 0.5) / N; return bend * 1.1 * Math.sin(PI * u) * (1 + 0.15 * Math.sin(i * 2.3)); };
  return (<>
    {floor === "carpet" ? <Surface p={[0, 0, 0]} s={[W, D]} rot={[-PI / 2, 0, 0]} kind="carpet" a="#c0263e" b="#ad1f36" unit={1.2} /> : <Surface p={[0, 0, 0]} s={[W, D]} rot={[-PI / 2, 0, 0]} kind="tile" a="#a8a49c" b="#9c988f" unit={2.2} />}
    {/* back wall: N vertical strips on a bulge curve (buckle) */}
    {Array.from({ length: N }, (_, i) => { const x = -W / 2 + (i + 0.5) * (W / N); const dz = strip(i); const dz2 = strip(i + 1) - strip(i - 1); return <group key={i} position={[x, CH / 2, bz + dz]} rotation={[bend * 0.18 * Math.sin(i * 1.7), Math.atan2(-dz2, 2 * W / N) * 0.9, 0]}><Surface p={[0, 0, 0]} s={[W / N + 0.03, CH]} kind="brick" a={wall[0]} b={wall[1]} unit={1.3} /></group>; })}
    {/* side walls */}
    {[-1, 1].map((sd) => <group key={sd} position={[sd * (W / 2 - bend * 0.5), CH / 2, 0]} rotation={[0, -sd * PI / 2 + sd * bend * 0.08, 0]}><Surface p={[0, 0, 0]} s={[D, CH]} kind="brick" a={wall[1]} b={wall[0]} unit={1.3} /></group>)}
    {/* ceiling joists */}
    <Surface p={[0, CH, 0]} s={[W, D]} rot={[PI / 2, 0, 0]} kind="plain" a="#6b4a32" b="#6b4a32" />
    {Array.from({ length: 7 }, (_, i) => <Box key={i} p={[-W / 2 + (i + 0.5) * (W / 7), CH - 0.15, 0]} s={[0.25, 0.3, D]} rot={[0, 0, bend * 0.05 * Math.sin(i * 3 + t * 20) * bend]} color="#8a5a32" line={2} />)}
    {/* high window on the back wall (the basement window seen from inside) */}
    <Box p={[-2.2, CH - 0.55, bz + 0.03 + strip(4)]} s={[1.5, 0.75, 0.06]} color="#f7f2e6" line={3} />
    <Box p={[-2.2, CH - 0.55, bz + 0.07 + strip(4)]} s={[1.3, 0.58, 0.02]} color={win > 0.5 ? "#7fb0d8" : "#5a7aa8"} line={1} />
    {cracks > 0 ? <SPlane k="bcracks" p={[0, CH / 2, bz + bend * 1.1 + 0.08]} s={[W * 0.7 * cracks, CH * 0.85]} px={[512, 256]} draw={(c, Wc, Hc) => { c.clearRect(0, 0, Wc, Hc); c.strokeStyle = INK; c.lineCap = "round"; for (let k = 0; k < 5; k++) { c.lineWidth = 8 - k; c.beginPath(); let x = Wc / 2, y = Hc / 2; c.moveTo(x, y); for (let i = 0; i < 7; i++) { x += (k % 2 ? 1 : -1) * (20 + hsh(i + k * 10) * 40); y += (hsh(i * 3 + k) - 0.5) * 80; c.lineTo(x, y); } c.stroke(); } c.fillStyle = "rgba(110,70,30,.9)"; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(Wc / 2 + (hsh(i + 40) - 0.5) * Wc * 0.6, Hc / 2 + (hsh(i + 60) - 0.5) * Hc * 0.4, 10, 26, 0, 0, PI * 2); c.fill(); } }} /> : null}
    {children}
  </>);
};

/* ---------- soil cross-section (front cut face at z=0, block x in [-X, X], y in [-Y, 0]) with a basement cavity ----------
   wet 0..1 = how far the soaked (dark) front has descended; mud 0..1 wobble of the soaked zone */
export const SoilSection: React.FC<{ X?: number; Y?: number; Z?: number; cav: [number, number, number]; wet?: number; t: number; mud?: number }> = ({ X = 10, Y = 7, Z = 6, cav, wet = 0, t, mud = 0 }) => {
  const [cw, ch] = [cav[0], cav[1]];
  const draw = (c: CanvasRenderingContext2D, Wc: number, Hc: number) => {
    const cols = ["#8a5a32", "#7a4a28", "#a0703c", "#6b4224", "#8f6236"]; const band = Hc / 5;
    cols.forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, i * band + Math.sin(i) * 10); for (let x = 0; x <= Wc; x += 32) c.lineTo(x, i * band + Math.sin(x * 0.01 + i * 2) * 12); c.lineTo(Wc, Hc); c.lineTo(0, Hc); c.fill(); });
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? "rgba(40,24,12,.35)" : "rgba(220,190,140,.45)"; c.beginPath(); c.ellipse(hsh(i) * Wc, hsh(i + 30) * Hc, 5 + hsh(i + 7) * 12, 4 + hsh(i + 8) * 8, hsh(i + 2) * 3, 0, PI * 2); c.fill(); }
    c.fillStyle = "#3fae5a"; c.fillRect(0, 0, Wc, 14); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(4, 4, Wc - 8, Hc - 8);
    // cavity (dark interior back wall)
    const sx = Wc / (2 * X), sy = Hc / Y; const x0 = Wc / 2 - (cw / 2) * sx, w0 = cw * sx, h0 = ch * sy;
    c.fillStyle = "#3d4258"; c.fillRect(x0, 0, w0, h0); c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 3; for (let y = 20; y < h0; y += 26) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w0, y); c.stroke(); }
  };
  const wetH = wet * Y;
  return (<group>
    <SPlane k={"soil" + X + Y + cw + ch} p={[0, -Y / 2, 0]} s={[2 * X, Y]} px={[1024, Math.round(1024 * Y / (2 * X))]} draw={draw} />
    <Box p={[0, -Y / 2, -Z / 2 - 0.01]} s={[2 * X, Y, Z - 0.02]} color="#6b4224" line={4} />
    <Surface p={[0, 0.005, -Z / 2]} s={[2 * X, Z]} rot={[-PI / 2, 0, 0]} kind="tile" a="#4fbf6a" b="#47b562" unit={2} />
    {wetH > 0.01 ? [-1, 1].map((sd) => { const wx = X - cw / 2 - 0.3; const yy = wetH * (1 + mud * 0.03 * Math.sin(t * 6 + sd)); return <mesh key={sd} position={[sd * (cw / 2 + 0.3 + wx / 2), -yy / 2, 0.02]}><planeGeometry args={[wx, yy]} /><meshBasicMaterial color="#1e2a55" transparent opacity={0.42 + mud * 0.15} depthWrite={false} /></mesh>; }) : null}
    {wetH > 0.01 ? [-1, 1].map((sd) => <mesh key={"f" + sd} position={[sd * (cw / 2 + 0.3 + (X - cw / 2 - 0.3) / 2), -wetH, 0.025]}><planeGeometry args={[X - cw / 2 - 0.3, 0.08]} /><meshBasicMaterial color="#9fd4ff" transparent opacity={0.6} depthWrite={false} /></mesh>) : null}
  </group>);
};
// pressure arrows pointing toward x=0 from both sides (k 0..1 = length/push), or outward when out = true
export const PushArrows: React.FC<{ x: number; ys: number[]; k: number; t: number; color?: string; out?: boolean; z?: number; L?: number }> = ({ x, ys, k, t, color = "#ff5a3a", out, z = 0.4, L = 2.0 }) => k <= 0.01 ? null : (
  <>{[-1, 1].map((sd) => ys.map((y, i) => { const pulse = 0.12 * Math.sin(t * 9 + i * 1.3) * k; const len = L * (0.35 + 0.65 * k); const cx = out ? sd * (x - len / 2 - 0.1 - pulse) : sd * (x + len / 2 + 0.15 + pulse); return <Arrow3D key={sd + "-" + i} p={[cx, y, z]} rot={[0, 0, out ? -sd * PI / 2 : sd * PI / 2]} L={len} depth={0.25} color={color} />; }))}</>
);
// iron weight block labelled e.g. "100 T"
export const Weight: React.FC<{ p: V3; s?: number; label?: string; rot?: V3 }> = ({ p, s = 1, label = "100 T", rot }) => (
  <group position={p} scale={s} rotation={rot}>
    <Extrude depth={1.0} color="#3a3f55" line={4} pts={[[-0.9, 0], [0.9, 0], [0.62, 1.2], [-0.62, 1.2]]} />
    <Box p={[0, 1.4, 0]} s={[0.7, 0.4, 0.5]} color="#3a3f55" line={3} />
    <SPlane k={"wt" + label} p={[0, 0.55, 0.52]} s={[1.3, 0.55]} px={[200, 84]} draw={(c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = "#ffffff"; c.font = "900 64px Inter, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W / 2, H / 2 + 3); }} />
  </group>
);
