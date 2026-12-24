// Hybrid25D v1 stage: plays a Beat[] manifest. One <ThreeCanvas frameloop="never"> (render-once per frame) for the 3D
// beats, HTML/SVG only for insert beats (WebGL is not mounted there at all), overlays projected with pure math.
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import { Beat, BallFlight, SHOWCASE } from "./showcase";
import { keepShadows, shotBox, RenderOnce, ShotCamera, SkyDome, Daylight, Haze, ShadowMode, projectPoint, V3, CamTrack, camAt, sunShadowDir, setSun } from "./runtime";
import { Puppet3D, CutoutMode } from "./Puppet3D";
import { handPoint, partPoint } from "./rig2d";
import { LIES_OVER4 } from "./hands4";
import { resolveActor } from "./performance";
import { fluidActor } from "./fluid3";
import { holdWheel, SEAT_PULL } from "./seat3";
import { pinHands } from "./hold3";
import { SetMeshes } from "./sets/SetMeshes";
import { makeCourt, COURT } from "./sets/Court";
import { makeBalcony } from "./sets/Balcony";
import { makeGarage } from "./sets/Garage";
import { SetBatch, T, lam } from "./sets/kit3d";
import { castOf, CastDict } from "./roles";
import { livingCam } from "./camera";
import { FIG_PX, WORLD_FIG_H, BALL_R3 } from "./metrics";
import { MacroPropInsert, CrossSectionDiagram, CaptionBar, RoleBadge, TitleBadge, ImpactRing, DustPuffs, SpeedLines, Sparkles, Vignette } from "./inserts";
import { INK, PROP } from "./palette";
import { bandOf } from "./lighting";
import { AmbientFX, RainGL, fxFade } from "./ambient";
import { FrameOverlay, SpeechCard, TransitionFX } from "./frames";
import { CctvPostGL } from "./post";
import { SmearGL, smearAt } from "./flowfx3";
import { stepTime } from "./motion";
import { STYLE, setH25Style, H25Style } from "./style";
import { GroundShade, COURT_OCCLUDERS } from "./shade";
import { EXTRA_SETS, ITEMS, HUD } from "./registry";
import type { LookV2, Look2On, Mood2Def } from "./look2/presets2";
import { cardOf, inShade, lookOf, moodOf, fogLenOf } from "./look2/presets2";
import { LookPost } from "./look2/post2";
import { staged2 } from "./look2/acting2";
import { plantedLegs } from "./look2/ground2";
import { lodOf } from "./look2/card2";
import type { ActorState, ActorTrack } from "./performance";

const SETS: Record<string, { make: () => SetBatch; center: V3; bounds: number; interior?: boolean; haze: [number, number]; light: number; tint?: string; ground?: number }> = {
  court: { make: makeCourt, center: COURT.center, bounds: 15, haze: [22, 95], light: 1, ground: 0.064 }, // court surface sits on a 6 cm slab
  balcony: { make: makeBalcony, center: [0, 3, 0], bounds: 12, haze: [24, 90], light: 1 },
  garage: { make: makeGarage, center: [0, 0, -1], bounds: 10, interior: true, haze: [30, 110], light: 0.75, tint: "#F6EEE2" },
};

export { ballAt } from "./ballmath";
import { ballAt } from "./ballmath";
// rim + net as their own tiny mesh (2 draw calls) so they can shake on the swish; the static hoop stays in the set batch
const HoopNet: React.FC<{ at: V3; shake: number; punch?: number }> = ({ at, shake, punch = 0 }) => {
  const net = useMemo(() => { const t = T.net().clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return lam("#ffffff", { map: t, side: THREE.DoubleSide, alphaTest: 0.4 }); }, []);
  return <group position={at} rotation={[0.06 * shake, 0, 0.045 * shake]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} material={lam("#E0692E")}><torusGeometry args={[0.24, 0.022, 6, 18]} /></mesh>
    <mesh position={[0.05 * shake, -0.23 * (1 + 0.22 * punch), 0.03 * shake]} rotation={[0.16 * shake, 0, 0.22 * shake]} scale={[1 - 0.12 * punch, 1 + 0.3 * punch, 1 - 0.12 * punch]} material={net}><cylinderGeometry args={[0.24, 0.16, 0.45, 12, 1, true]} /></mesh>
  </group>;
};
let shTex: THREE.CanvasTexture | null = null;
// v2: contact shadow = dark crisp core (the ball touching the court) inside a soft sun-thrown penumbra. v1.5 had the
// gradient fill swallowed by a comment, so the texture was blank and the landing read as a faint smudge.
const ballShadowTex = () => { if (shTex) return shTex; const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(14,9,6,1)"); g.addColorStop(0.42, "rgba(14,9,6,0.92)"); g.addColorStop(0.72, "rgba(20,13,8,0.45)"); g.addColorStop(1, "rgba(22,14,9,0)");
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  shTex = new THREE.CanvasTexture(cv); return shTex; };
let ballTex: THREE.CanvasTexture | null = null;
const ballTexture = () => { if (ballTex) return ballTex; const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d")!, r = 56, lw = 6;
  c.translate(64, 64); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = PROP.ball; c.fill(); c.lineWidth = lw; c.strokeStyle = INK; c.stroke();
  c.save(); c.clip(); c.globalAlpha = 0.22; c.fillStyle = "#7A3A10"; c.beginPath(); c.arc(r * 0.35, r * 0.35, r * 0.9, 0, 7); c.fill(); c.restore();
  c.lineWidth = lw * 0.72; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke();
  c.beginPath(); c.arc(-r * 1.35, 0, r * 0.95, -0.75, 0.75); c.stroke(); c.beginPath(); c.arc(r * 1.35, 0, r * 0.95, Math.PI - 0.75, Math.PI + 0.75); c.stroke();
  ballTex = new THREE.CanvasTexture(cv); ballTex.colorSpace = THREE.SRGBColorSpace; return ballTex; };
const BallSprite: React.FC<{ p: V3; spin: number; sq?: number; floor?: number }> = ({ p, spin, sq = 1, floor }) => {
  const g = useRef<THREE.Group>(null), R = BALL_R3;
  useFrame(({ camera }) => { if (g.current) g.current.quaternion.copy(camera.quaternion); });
  const hgt = floor === undefined ? 0 : Math.max(0, p[1] - R * (56 / 64) - floor); // visible radius (texture disc = 56/64 of the quad)
  return <>
    <group ref={g} position={[p[0], p[1] - R * (1 - sq), p[2]]}><group scale={[1 / Math.sqrt(sq), sq, 1]}><mesh rotation={[0, 0, spin]}><planeGeometry args={[2 * R, 2 * R]} /><meshBasicMaterial map={ballTexture()} alphaTest={0.3} toneMapped={false} fog={false} /></mesh></group></group>
    {floor !== undefined ? (() => { // grounded contact shadow: tight + dark on contact, grows, softens and slides along the sun as the ball rises
      const [sx, sz] = sunShadowDir(), off = Math.min(hgt, 3), k = Math.min(1, hgt / 1.2), yaw = Math.atan2(sz, sx);
      return <>
        <mesh position={[p[0] + sx * off * 0.55, floor + 0.009, p[2] + sz * off * 0.55]} rotation={[-Math.PI / 2, 0, -yaw]} renderOrder={1}>
          <planeGeometry args={[0.36 * (1 + 0.9 * k) * 1.45, 0.24 * (1 + 0.35 * k) * 1.45]} /><meshBasicMaterial map={ballShadowTex()} transparent depthWrite={false} opacity={0.82 * Math.max(0.18, 1 - hgt * 0.32)} polygonOffset polygonOffsetFactor={-4} toneMapped={false} /></mesh>
        {hgt < 0.25 ? <mesh position={[p[0], floor + 0.01, p[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} scale={sq < 1 ? [1.12, 1, 1] : [1, 1, 1]}>
          <planeGeometry args={[0.2 * 1.45, 0.13 * 1.45]} /><meshBasicMaterial map={ballShadowTex()} transparent depthWrite={false} opacity={0.95 * (1 - hgt / 0.25)} polygonOffset polygonOffsetFactor={-5} toneMapped={false} /></mesh> : null}
      </>; })() : null}
  </>;
};

// v2 rim halo: soft additive glow behind a puppet in dark bands (separates the white heads from a near-black world)
let haloTex: THREE.CanvasTexture | null = null;
const halo = () => { if (haloTex) return haloTex; const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,0.55)"); g.addColorStop(0.5, "rgba(255,255,255,0.22)"); g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); haloTex = new THREE.CanvasTexture(cv); return haloTex; };
const RimHalo: React.FC<{ p: V3; H: number; color: string; a: number }> = ({ p, H, color, a }) => {
  const g = useRef<THREE.Group>(null);
  useFrame(({ camera }) => { if (g.current) g.current.quaternion.copy(camera.quaternion); });
  return <group ref={g} position={[p[0], p[1] + H * 0.62, p[2]]}><mesh renderOrder={5}><planeGeometry args={[H * 1.25, H * 1.5]} />
    <meshBasicMaterial map={halo()} color={color} transparent opacity={a} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} /></mesh></group>;
};

// v2 band grade inside WebGL (perf pass): one full-screen quad with fixed-function blending, drawn last. Replaces a CSS
// mix-blend-mode layer that forced a full-frame composite (+27 % frame time on the night beat). HUD/captions stay ungraded.
const gradeVert = `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`, gradeFrag = `uniform vec3 col; uniform float a; uniform float screen;
void main(){ gl_FragColor = screen > 0.5 ? vec4(col * a, 1.0) : vec4(mix(vec3(1.0), col, a), 1.0); }`;
const GradeQuad: React.FC<{ color: string; alpha: number; blend: "multiply" | "screen" | "soft-light" }> = ({ color, alpha, blend }) => {
  const scr = blend === "screen", mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: gradeVert, fragmentShader: gradeFrag, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: scr ? THREE.OneFactor : THREE.DstColorFactor, blendDst: scr ? THREE.OneMinusSrcColorFactor : THREE.ZeroFactor,
    uniforms: { col: { value: new THREE.Color(color).convertLinearToSRGB() }, a: { value: blend === "soft-light" ? alpha * 0.6 : alpha }, screen: { value: scr ? 1 : 0 } } }), [color, alpha, blend, scr]);
  return <mesh frustumCulled={false} renderOrder={10000} material={mat}><planeGeometry args={[2, 2]} /></mesh>;
};

export type StageProps = { beats?: Beat[]; shadowMode?: ShadowMode; cutoutMode?: CutoutMode; dpr?: number; overlays?: boolean; aa?: boolean; cast?: CastDict; style?: H25Style;
  /** FX / overlay renderer. "gl" (default for style "v2"): rain as clip-space triangles and the CCTV grade as one post quad,
   *  inside the WebGL pass, same pixels as the DOM layers without full-frame compositing (rules/HYBRID-25D-V2-AUDIT.md 6b-6d).
   *  "svg" (default for "v1"): SVG rain + CSS blend layers. "off": no ambient FX (benchmarks only) */
  fxMode?: "svg" | "gl" | "off";
  /** close-up polish of the 2D cast (style.ts STYLE.polish). Off by default: the v2 QA comps keep their pixels */
  polish?: boolean;
  /** fluid motion (fluid3.ts): anticipation, overlap, arcs, curved back, living holds, real turns. Default for new videos; switches polish on too */
  fluid?: boolean;
  /** look v2 (look2/, docs/look-v2-audit.md): false = every pixel as before. true, "full" or single parts: new world light, depth ink, glow, film curve, paired moods, staggered acting */
  lookV2?: LookV2;
  /** internal (melt): only the drawn overlays of this shot, over the picture that is already there */
  ghost?: Beat };
/** look v2 on one resolved actor: the pose-key timeline, then walking feet that stay on their spot. Runs before the pins, so held hands stay on what they hold */
const act2Of = (L: Look2On | null, a: ActorTrack, s: ActorState, t: number, d: ReturnType<typeof castOf>, cam?: V3): ActorState => { if (!L) return s; let q = a.act2 && L.acting ? staged2(a.act2, s, t, a.id, { fluid: !!STYLE.fluid }) : s;
  if (L.feet && cam && a.mode === "walk" && !a.ground && !q.pose.back) { const v = (u: number) => resolveActor(a, u).pos, p0 = v(t - 0.03), p1 = v(t + 0.03), k = Math.min(1, Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) / 0.06 / 0.5); if (k > 0.02) { const H = WORLD_FIG_H * d.scale, w = plantedLegs(a.path, t, { H, leg: d.P.thigh + d.P.shin, facing: q.pose.facing, cam, ground: q.floor, front: q.pose.view === "front" }), mx = (A: typeof w.near, B: typeof w.near) => ({ ...A, foot: [A.foot[0] + (B.foot[0] - A.foot[0]) * k, A.foot[1] + (B.foot[1] - A.foot[1]) * k] as [number, number], pitch: (A.pitch ?? 0) + ((B.pitch ?? 0) - (A.pitch ?? 0)) * k }); q = { ...q, pose: { ...q.pose, legNear: mx(q.pose.legNear, w.near), legFar: mx(q.pose.legFar, w.far) } }; } }
  return q; };
export const Hybrid25DStage: React.FC<StageProps> = ({ beats = SHOWCASE, shadowMode = "decal", cutoutMode = "blend", dpr = 1.5, overlays = true, aa = true, cast, style = "v1", fxMode = style === "v2" ? "gl" : "svg", polish = false, fluid = false, lookV2 = false, ghost }) => {
  if (STYLE.name !== style || !!STYLE.polish !== (polish || (fluid && style === "v2")) || !!STYLE.fluid !== (fluid && style === "v2")) setH25Style(style, polish, fluid); // style is global render state (ink, proportions); v1 comps always reset it
  const f = useCurrentFrame(), { width: w, height: h } = useVideoConfig(), port = h > w;
  const own = ghost ?? beats.find((b) => f >= b.from && f < b.from + b.dur) ?? beats[beats.length - 1];
  // melt (flow3.ts): the shot before goes on under the first frames of this one. One canvas draws both: first the old shot, its picture is kept, then the new shot, and the old picture lies on top and fades
  const meltN = !ghost && own.transition?.in === "melt" ? own.transition.frames ?? 10 : 0, old = meltN && f - own.from < meltN ? beats[beats.indexOf(own) - 1] : undefined, melting = !!old && old.set !== "insert" && own.set !== "insert";
  const [kept, setKept] = useState(-1), keep = useRef<HTMLCanvasElement>(null), wait = useRef<number | null>(null), first = melting && kept !== f, beat = first ? old! : own;
  useLayoutEffect(() => { if (!melting) return; const h0 = delayRender(`H25 melt ${f}`); wait.current = h0; return () => { wait.current = null; continueRender(h0); }; }, [f, melting]);
  const drawn = (c: HTMLCanvasElement) => { if (first) { const k = keep.current; k?.getContext("2d")?.drawImage(c, 0, 0, k.width, k.height); setKept(f); } else if (wait.current !== null) { const h0 = wait.current; wait.current = null; continueRender(h0); } };
  // v2 time: a stepped footage frame (CCTV / camcorder fps) steps EVERYTHING; `step` steps only the characters
  const footFps = (beat.frame ?? []).find((x) => x.fps)?.fps, t0 = footFps ? stepTime((f - beat.from) / 30, 30 / footFps) : (f - beat.from) / 30, t = beat.play ? beat.play.t0 + beat.play.rate * t0 : t0;
  const tc = stepTime(t, beat.step ?? 1), band0 = beat.light ? bandOf(beat.light) : null, L2 = beat.set === "insert" ? null : lookOf(lookV2, beat.look2), mood2 = L2 ? moodOf(L2, band0, (SETS[beat.set] ?? EXTRA_SETS[beat.set])?.interior) : null, band = L2?.mood ? mood2!.band : band0; if (!ghost) setSun(band?.sunDir);
  // fxMode "gl": an active CCTV frame is graded inside WebGL (post.tsx) instead of 4 full-frame CSS blend layers
  const cctvGL = fxMode === "gl" && (beat.frame ?? []).some((x) => x.kind === "cctv" && !((x.t0 !== undefined && t < x.t0) || (x.t1 !== undefined && t > x.t1)));
  // cast resolution: beat.cast > stage cast prop > family / role presets > extra_<seed>; specs compile once (memoized)
  const defs = useMemo(() => { const dict: CastDict = { ...cast, ...beat.cast }; const o: Record<string, ReturnType<typeof castOf>> = {}; for (const a of beat.actors ?? []) o[a.id] = castOf(a.id, dict); return o; }, [beat, cast]);
  const is3D = beat.set !== "insert", S = is3D ? SETS[beat.set] ?? EXTRA_SETS[beat.set] : null;
  const cam0 = (port ? beat.cam9 ?? beat.cam : beat.cam) as CamTrack | undefined, cam = useMemo(() => (cam0 && fluid && style === "v2" ? livingCam(cam0, beat.live, beat.from) : cam0), [cam0, fluid, style, beat]), D = beat.play ? Math.max(beat.play.t0, beat.play.t0 + (beat.play.rate * (beat.dur - 1)) / 30) : (beat.dur - 1 + (beat.tail ?? 0)) / 30;
  const box = useMemo(() => (cam && S && STYLE.hands && shadowMode === "crisp" ? shotBox(cam, beat.play?.t0 ?? 0, D, S, beat.shadowFit) : undefined), [cam, S, shadowMode, beat, D]);
  const ck = cam ? camAt(cam, t, D) : null, slope = EXTRA_SETS[beat.set]?.slope ?? 0;
  const actors = useMemo(() => (beat.actors ?? []).map((a) => { const d = defs[a.id];
    const ro = { scale: d.scale, hipY: d.P.hipY, leg: d.P.thigh + d.P.shin, ank: d.P.shoeH * 0.62, cam: ck ? [ck.pos[0], ck.pos[2]] as [number, number] : undefined };
    const s = act2Of(L2, a, STYLE.fluid ? fluidActor(a, tc, ro, d) : resolveActor(a, tc, ro), tc, d, ck?.pos as V3 | undefined); const g = s.grip ? holdWheel(d, a, s, tc, ck?.pos as V3 | undefined, S?.ground ?? 0) : s; return { a, s: a.pin ? pinHands(d, a, g, tc, ck?.pos as V3 | undefined, S?.ground ?? 0) : g }; }), [beat, fluid, tc, defs, lookV2, ck?.pos[0], ck?.pos[1], ck?.pos[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const proj = (p: V3) => (ck ? projectPoint(ck, w, h, p) : { x: 0, y: 0, visible: false });
  const metre = (p: V3) => { const a = proj(p), b = proj([p[0], p[1] + 1, p[2]]); return Math.abs(a.y - b.y); };
  const ball0 = beat.ball ? ballAt(beat.ball, t) : null, gnd = S ? S.ground ?? 0 : 0;
  // v2: the ball flight sits on the court slab like the actors (v1.5 sank it 6.4 cm into the court, hiding its shadow)
  const ball = ball0 ? { ...ball0, p: [ball0.p[0], ball0.p[1] + gnd, ball0.p[2]] as V3 } : null, swish = beat.ball ? t - beat.ball.t - beat.ball.dur : -1;
  // swish: the ball punches the net down and back (quick 3-4 frame sway at ~8 Hz), then it rings out in 1-2 bounces
  const shake = swish > 0 ? Math.exp(-swish * 6.5) * Math.sin(swish * Math.PI * 2 * 8) * 1.6 : 0, punch = swish > 0 ? Math.exp(-swish * 9) * (1 - Math.exp(-swish * 45)) : 0;
  // per-shot texture density: the largest on-screen figure height over the shot (camera a, mid, b) -> canvas dpr bucket,
  // >= 1.5 texels per screen pixel, capped by `dpr`. Wide shots draw + upload 4x fewer pixels than close-ups.
  const dprOf = useMemo(() => {
    const out: Record<string, number> = {}; if (!cam) return out;
    for (const a of beat.actors ?? []) { let px = 0;
      for (const uu of [0, 0.25, 0.5, 0.75, 1]) { const tt = uu * D, k = camAt(cam, tt, D), p = resolveActor(a, tt).pos, H = WORLD_FIG_H * defs[a.id].scale;
        const q0 = projectPoint(k, w, h, p), q1 = projectPoint(k, w, h, [p[0], p[1] + H, p[2]]); px = Math.max(px, Math.abs(q0.y - q1.y)); }
      const need = (px * 1.5) / (FIG_PX * defs[a.id].scale); out[a.id] = Math.min(dpr, [0.35, 0.5, 0.75, 1, 1.25, 1.5, 2].find((b) => b >= need) ?? 2); }
    return out; }, [beat, cam, w, h, dpr, defs, D]);
  // look v2: what the figures get from the mood, and their own card options (cut-out edge, rim, satin ...: all off unless asked for)
  const face2 = (id: string, s: ActorState): { tint?: string; card?: React.ComponentProps<typeof Puppet3D>["card"]; slate?: { col: string; k: number } } => { if (!L2 || !mood2) return {}; const c2 = cardOf(L2, id, mood2), H = WORLD_FIG_H * defs[id].scale; let lod = {}; if (c2.lod && ck) { const g0 = S?.ground ?? 0, a0 = projectPoint(ck, w, h, [s.pos[0], s.pos[1] + g0, s.pos[2]]), a1 = projectPoint(ck, w, h, [s.pos[0], s.pos[1] + g0 + H, s.pos[2]]); lod = lodOf((Math.abs(a0.y - a1.y) * 1080) / Math.min(w, h) / 425); }
    return { ...(c2.inShade ? { tint: inShade(mood2.face, c2.inShade) } : {}), card: { ...c2, ...lod }, ...(mood2.silhouette ? { slate: { col: mood2.face.face, k: mood2.silhouette } } : {}) }; };
  /** a hand that comes out of the picture (ArmPose.toward): that arm gets its own bent card, the figure is drawn without it */
  const arm2 = (id: string, s: ActorState) => { const q = s.pose.armNear.toward; if (!L2 || !q || !cardOf(L2, id, mood2!).reach || s.pose.back) return null; const H = WORLD_FIG_H * defs[id].scale, f = s.pose.facing; return { toward: q, from: 0.05 * H * f, to: handPoint(defs[id], s.pose, "near")[0] * H }; };
  // fog: v1 set haze; a band brings its own fog; dof pulls the fog in behind the first actor (focus haze, no blur pass)
  const hazeOf = () => { if (!S) return {}; const near = band ? band.fogNear : S.haze[0], far = band ? band.fogFar : S.haze[1], color = band?.fog;
    if (!beat.dof || !ck || !actors[0]) return { near, far, color };
    const p = actors[0].s.pos, d = Math.hypot(ck.pos[0] - p[0], ck.pos[1] - p[1] - 1, ck.pos[2] - p[2]), am = beat.dof.amount ?? 0.6;
    return { near: Math.min(near, d * 1.1), far: Math.min(far, d * (1.1 + 6 * (1 - am)) + 2), color }; };
  const fogged = (m: Mood2Def): Mood2Def => { const q = hazeOf(), near = q.near ?? m.band.fogNear, far = q.far ?? m.band.fogFar, moved = !L2?.mood || beat.dof; return moved ? { ...m, band: { ...m.band, fogNear: near, fogFar: far }, fogLen: fogLenOf(m.band, near, far) } : m; };
  const tr = beat.transition, trN = tr?.frames ?? 6, fi = f - beat.from, fo = beat.from + beat.dur - f;
  const trU = tr?.in && tr.in !== "cut" && fi < trN / 2 ? 0.5 + fi / trN : tr?.out && tr.out !== "cut" && fo <= trN / 2 ? 0.5 - fo / trN : -1, trK = fi < trN / 2 ? tr?.in : tr?.out;
  return (
    <AbsoluteFill style={ghost ? undefined : { background: "#EADCC4" }}>
      {is3D && S && ck && !ghost ? (
        <ThreeCanvas width={w} height={h} frameloop="never" flat shadows={keepShadows(shadowMode)} gl={{ antialias: aa, powerPreference: "high-performance" }} camera={{ fov: 40, position: [0, 2, 10], near: 0.1, far: 400 }}>
          <SkyDome colors={band?.sky} />
          <Haze {...hazeOf()} />
          <Daylight mode={shadowMode} shotId={beat.id} bounds={S.bounds} center={S.center} interior={S.interior} intensity={S.light} cols={band ?? undefined} look={shadowMode === "crisp" ? ck.look : undefined} fit={beat.shadowFit} box={box} view={shadowMode === "crisp" ? { pos: ck.pos, fov: ck.fov } : undefined} />
          <SetMeshes make={S.make} mode={shadowMode} id={beat.set} />
          {EXTRA_SETS[beat.set]?.Extra ? React.createElement(EXTRA_SETS[beat.set].Extra!, { t, o: beat.setOpts }) : null}
          {STYLE.name === "v2" && beat.set === "court" && (band?.shadow ?? 0.54) >= 0.45 ? <GroundShade occ={COURT_OCCLUDERS} y={(S.ground ?? 0) + 0.004} opacity={0.36 * ((band?.shadow ?? 0.54) / 0.62)} /> : null}
          {band?.rim && STYLE.rimGlow ? actors.map(({ a, s }) => <RimHalo key={"h" + a.id} p={[s.pos[0], s.pos[1] + (S.ground ?? 0), s.pos[2]]} H={WORLD_FIG_H * defs[a.id].scale} color={band.rim!} a={0.5 * STYLE.rimGlow} />) : null}
          {band?.grade ? <GradeQuad color={band.grade.color} alpha={band.grade.alpha} blend={band.grade.blend} /> : null}
          {fxMode === "gl" ? (beat.fx ?? []).map((sp, i) => sp.kind === "rain" && fxFade(sp, t) > 0 ? <RainGL key={"rg" + i} t={t} w={w} h={h} s={sp} fade={fxFade(sp, t)} /> : null) : null}
          {actors.map(({ a, s }) => <Puppet3D key={a.id} def={defs[a.id]} pose={arm2(a.id, s) ? { ...s.pose, armNear: { ...s.pose.armNear, none: true } } : s.pose} p={[s.pos[0], s.pos[1] + (S.ground ?? 0), s.pos[2]]} floor={s.floor + (S.ground ?? 0)} dpr={dprOf[a.id] ?? dpr} mode={cutoutMode} tint={band ? band.puppetTint : S.tint} shadowOpacity={band ? band.shadow : undefined} shadow={L2?.noShadows !== "figures"} roll={s.roll} hide={s.hide} slope={s.gslope ?? slope} tilt={s.tilt} pull={a.pull ?? (s.grip ? SEAT_PULL : undefined)} plane={a.plane} {...face2(a.id, s)} />)}
          {L2 ? actors.map(({ a, s }) => { const r = arm2(a.id, s); return r && !s.hide ? <Puppet3D key={"reach_" + a.id} def={defs[a.id]} pose={{ ...s.pose, only: "arm" }} p={[s.pos[0], s.pos[1] + (S.ground ?? 0), s.pos[2]]} floor={s.floor + (S.ground ?? 0)} dpr={dprOf[a.id] ?? dpr} mode={cutoutMode} tint={band ? band.puppetTint : S.tint} shadow={false} roll={s.roll} tilt={s.tilt} plane={a.plane} renderOrder={2} {...face2(a.id, s)} reach={r} /> : null; }) : null}
          {actors.map(({ a, s }) => a.pin?.over && !s.hide && (LIES_OVER4.has(s.pose.armNear.shape) || LIES_OVER4.has(s.pose.armFar.shape)) ? <Puppet3D key={"hands_" + a.id} def={defs[a.id]} pose={{ ...s.pose, only: "hands" }} p={[s.pos[0], s.pos[1] + (S.ground ?? 0), s.pos[2]]} floor={s.floor + (S.ground ?? 0)} dpr={dprOf[a.id] ?? dpr} mode={cutoutMode} tint={band ? band.puppetTint : S.tint} shadow={false} roll={s.roll} tilt={s.tilt} pull={a.pin.over} plane={a.plane} renderOrder={1} {...face2(a.id, s)} /> : null)}
          {actors.map(({ a, s }) => a.pin?.arm && !s.hide ? <Puppet3D key={"arm_" + a.id} def={defs[a.id]} pose={{ ...s.pose, only: "arm" }} p={[s.pos[0], s.pos[1] + (S.ground ?? 0), s.pos[2]]} floor={s.floor + (S.ground ?? 0)} dpr={dprOf[a.id] ?? dpr} mode={cutoutMode} tint={band ? band.puppetTint : S.tint} shadow={false} roll={s.roll} tilt={s.tilt} pull={a.pin.arm} plane={a.plane} renderOrder={1} {...face2(a.id, s)} /> : null)}
          {(beat.items ?? []).map((it, i) => { const C = ITEMS[it.kind]; return C ? <C key={it.kind + i} it={it} t={t} tint={band ? band.puppetTint : "#ffffff"} shadow={band ? band.shadow : 0.54} slope={slope} /> : null; })}
          {beat.set === "court" ? <HoopNet at={[COURT.hoop[0] + 0.3, 2.95 + (S.ground ?? 0) * 0, COURT.hoop[2]]} shake={shake} punch={punch} /> : null}
          {ball ? <BallSprite p={ball.p} sq={ball.sq} floor={S.ground ?? 0} spin={-(t - (beat.ball?.t ?? 0)) * 9} /> : null}
          <ShotCamera k={ck} />
          {L2 && mood2 ? <LookPost look={L2} mood={fogged(mood2)} own={!cctvGL && !(cam && smearAt(cam, t) > 0)} lookAt={ck.look} w={w} h={h} shadowBox={box?.bounds} /> : null}
          {cctvGL ? <CctvPostGL w={w} h={h} bandVignette={band?.vignette ?? 0.28} /> : cam && smearAt(cam, t) > 0 ? <SmearGL cam={cam} t={t} dur={D} asp={w / h} /> : null}
          <RenderOnce f={first ? f - 0.5 : f} onDone={melting ? drawn : undefined} />
        </ThreeCanvas>
      ) : null}
      {!is3D ? (beat.insert ?? []).map((ins, i) => t >= ins.t0 && t < ins.t1 ? (ins.kind === "sneaker_macro"
        ? <MacroPropInsert key={i} t={t - ins.t0} dur={ins.t1 - ins.t0} w={w} h={h} /> : <CrossSectionDiagram key={i} t={t - ins.t0} w={w} h={h} />) : null) : null}
      {(() => { const dom = !is3D || fxMode === "off" ? [] : fxMode === "gl" ? (beat.fx ?? []).filter((sp) => sp.kind !== "rain") : beat.fx ?? [];
        return dom.length ? <AmbientFX specs={dom} t={t} w={w} h={h} /> : null; })()}
      {overlays && !first ? <>
        {cctvGL ? null : <Vignette strength={is3D ? L2?.vignette ?? band?.vignette ?? 0.28 : 0.2} />}{/* cctvGL: drawn under the grade in post.tsx, as CSS would */}
        {is3D ? <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
          {(beat.vfx ?? []).map((v, i) => {
            if (v.kind === "speed") { const s0 = actors[0]; if (!s0 || t < v.t0 || t > v.t1) return null; const p: V3 = [s0.s.pos[0], s0.s.pos[1] + 0.85, s0.s.pos[2]], q = proj(p);
              return <g key={i} opacity={Math.min(1, (t - v.t0) / 0.25, (v.t1 - t) / 0.2)}><SpeedLines x={q.x} y={q.y} t={t} s={metre(p)} dir={v.dir} /></g>; } // eased in/out, never a pop
            if (v.kind === "sparkle") { if (t < v.t0 || t > v.t1) return null; const q = proj(v.at); return <Sparkles key={i} x={q.x} y={q.y} t={t - v.t0} s={metre(v.at)} />; }
            const q = proj(v.at), s = metre(v.at) * (v.size ?? 1);
            return v.kind === "ring" ? <ImpactRing key={i} x={q.x} y={q.y} t={t - v.t} s={s} /> : <DustPuffs key={i} x={q.x} y={q.y} t={t - v.t} s={s} seed={i + 1} dir={v.kind === "dust" ? v.dir ?? 1 : 1} power={v.kind === "dust" ? v.power ?? 1 : 1} />;
          })}
        </svg> : null}
        {(beat.frame ?? []).map((fr, i) => <FrameOverlay key={"fr" + i} f={fr} t={t} w={w} h={h} gl={cctvGL && fr.kind === "cctv"} />)}
        {(beat.hud ?? []).map((o, i) => { const C = HUD[o.kind]; return C ? <C key={"hud" + i} o={o} t={t} t0={t0} w={w} h={h} proj={proj} metre={metre} at={(id) => actors.find((x) => x.a.id === id)?.s.pos}
          hand={(id, which) => { const ac = actors.find((x) => x.a.id === id); if (!ac) return undefined; const d = defs[id], [hx, hy] = handPoint(d, ac.s.pose, which), H = WORLD_FIG_H * d.scale, p = ac.s.pos; return [p[0] + hx * H, p[1] + hy * H, p[2]]; }}
          part={(id, which) => { const ac = actors.find((x) => x.a.id === id); if (!ac) return undefined; const d = defs[id], [hx, hy] = partPoint(d, ac.s.pose, which), H = WORLD_FIG_H * d.scale, p = ac.s.pos; return [p[0] + hx * H, p[1] + (S?.ground ?? 0) + hy * H, p[2]]; }} /> : null; })}
        {(beat.speech ?? []).map((sp, i) => { const ac = actors.find((x) => x.a.id === sp.actor); if (!ac || t < sp.t0 || t > sp.t1) return null;
          const d = defs[ac.a.id], q = proj([ac.s.pos[0], ac.s.pos[1] + (d.top ?? 1.05) * WORLD_FIG_H * d.scale + 0.1, ac.s.pos[2]]);
          return <SpeechCard key={"sp" + i} x={q.x} y={q.y} t={t - sp.t0} w={w} h={h} label={sp.label} tagColor={sp.tagColor} small={sp.small} text={sp.text} />; })}
        {(beat.badges ?? []).map((b, i) => { const ac = actors.find((x) => x.a.id === b.actor); if (!ac) return null;
          const d = defs[ac.a.id], top: V3 = [ac.s.pos[0], ac.s.pos[1] + (d.top ?? 1.05) * WORLD_FIG_H * d.scale + 0.14, ac.s.pos[2]], q = proj(top);
          return <RoleBadge key={i} name={b.name} role={b.role} color={b.color} t={t - b.t} x={q.x} y={q.y} w={w} h={h} />; })}
        {(beat.captions ?? []).map((c, i) => <CaptionBar key={i} text={c.text} t={t} t0={c.t0} t1={c.t1} w={w} h={h} />)}
        {beat.title ? <TitleBadge text={beat.title.text} sub={beat.title.sub} t={t - beat.title.t} w={w} h={h} /> : null}
      </> : null}
      {trK && trU >= 0 ? <TransitionFX kind={trK} u={trU} dir={tr?.dir ?? 1} w={w} h={h} color={band?.fog} /> : null}
      {melting ? <AbsoluteFill style={{ opacity: 1 - (f - own.from + 1) / (meltN + 1) }}>
        <canvas ref={keep} width={w} height={h} style={{ width: w, height: h }} />
        {first ? null : <Hybrid25DStage beats={beats} ghost={old} {...{ shadowMode, cutoutMode, dpr, overlays, aa, cast, style, fxMode, polish, fluid, lookV2 }} />}
      </AbsoluteFill> : null}
    </AbsoluteFill>
  );
};
