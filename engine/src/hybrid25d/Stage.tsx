// Hybrid25D v1 stage: plays a Beat[] manifest. One <ThreeCanvas frameloop="never"> (render-once per frame) for the 3D
// beats, HTML/SVG only for insert beats (WebGL is not mounted there at all), overlays projected with pure math.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame } from "@react-three/fiber";
import { Beat, BallFlight, SHOWCASE } from "./showcase";
import { RenderOnce, ShotCamera, SkyDome, Daylight, Haze, ShadowMode, projectPoint, V3, CamTrack, camAt } from "./runtime";
import { Puppet3D, CutoutMode } from "./Puppet3D";
import { resolveActor } from "./performance";
import { SetMeshes } from "./sets/SetMeshes";
import { makeCourt, COURT } from "./sets/Court";
import { makeBalcony } from "./sets/Balcony";
import { makeGarage } from "./sets/Garage";
import { SetBatch, T, lam } from "./sets/kit3d";
import { castOf, CastDict } from "./roles";
import { FIG_PX, WORLD_FIG_H, BALL_R3 } from "./metrics";
import { MacroPropInsert, CrossSectionDiagram, CaptionBar, RoleBadge, TitleBadge, ImpactRing, DustPuffs, SpeedLines, Sparkles, Vignette } from "./inserts";
import { INK, PROP } from "./palette";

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
const ballShadowTex = () => { if (shTex) return shTex; const cv = document.createElement("canvas"); cv.width = cv.height = 64; const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(12,8,5,1)"); g.addColorStop(0.55, "rgba(12,8,5,0.95)"); g.addColorStop(0.8, "rgba(18,12,7,0.5)"); g.addColorStop(1, "rgba(20,13,8,0)"); // v1.4: darker contact core c.fillStyle = g; c.fillRect(0, 0, 64, 64);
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
  const hgt = floor === undefined ? 0 : Math.max(0, p[1] - R - floor);
  return <>
    <group ref={g} position={[p[0], p[1] - R * (1 - sq), p[2]]}><group scale={[1 / Math.sqrt(sq), sq, 1]}><mesh rotation={[0, 0, spin]}><planeGeometry args={[2 * R, 2 * R]} /><meshBasicMaterial map={ballTexture()} alphaTest={0.3} toneMapped={false} fog={false} /></mesh></group></group>
    {floor !== undefined ? <mesh position={[p[0], floor + 0.009, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={Math.max(0.45, 1 - hgt * 0.18)} renderOrder={1}>
      <planeGeometry args={[0.34 * 1.45, 0.26 * 1.45]} /><meshBasicMaterial map={ballShadowTex()} transparent depthWrite={false} opacity={Math.max(0.2, 1 - hgt * 0.22)} polygonOffset polygonOffsetFactor={-4} toneMapped={false} /></mesh> : null}
  </>;
};

export type StageProps = { beats?: Beat[]; shadowMode?: ShadowMode; cutoutMode?: CutoutMode; dpr?: number; overlays?: boolean; aa?: boolean; cast?: CastDict };
export const Hybrid25DStage: React.FC<StageProps> = ({ beats = SHOWCASE, shadowMode = "decal", cutoutMode = "blend", dpr = 1.5, overlays = true, aa = true, cast }) => {
  const f = useCurrentFrame(), { width: w, height: h } = useVideoConfig(), port = h > w;
  const beat = beats.find((b) => f >= b.from && f < b.from + b.dur) ?? beats[beats.length - 1];
  const t = (f - beat.from) / 30, u = Math.min(1, (f - beat.from) / Math.max(1, beat.dur - 1));
  // cast resolution: beat.cast > stage cast prop > family / role presets > extra_<seed>; specs compile once (memoized)
  const defs = useMemo(() => { const dict: CastDict = { ...cast, ...beat.cast }; const o: Record<string, ReturnType<typeof castOf>> = {}; for (const a of beat.actors ?? []) o[a.id] = castOf(a.id, dict); return o; }, [beat, cast]);
  const is3D = beat.set !== "insert", S = is3D ? SETS[beat.set] : null;
  const cam = (port ? beat.cam9 ?? beat.cam : beat.cam) as CamTrack | undefined, D = (beat.dur - 1) / 30;
  const ck = cam ? camAt(cam, t, D) : null;
  const actors = useMemo(() => (beat.actors ?? []).map((a) => { const d = defs[a.id];
    return { a, s: resolveActor(a, t, { scale: d.scale, hipY: d.P.hipY, leg: d.P.thigh + d.P.shin, ank: d.P.shoeH * 0.62, cam: ck ? [ck.pos[0], ck.pos[2]] : undefined }) }; }), [beat, t, defs, ck?.pos[0], ck?.pos[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const proj = (p: V3) => (ck ? projectPoint(ck, w, h, p) : { x: 0, y: 0, visible: false });
  const metre = (p: V3) => { const a = proj(p), b = proj([p[0], p[1] + 1, p[2]]); return Math.abs(a.y - b.y); };
  const ball = beat.ball ? ballAt(beat.ball, t) : null, swish = beat.ball ? t - beat.ball.t - beat.ball.dur : -1;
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
  return (
    <AbsoluteFill style={{ background: "#EADCC4" }}>
      {is3D && S && ck ? (
        <ThreeCanvas width={w} height={h} frameloop="never" flat gl={{ antialias: aa, powerPreference: "high-performance" }} camera={{ fov: 40, position: [0, 2, 10], near: 0.1, far: 400 }}>
          <SkyDome />
          <Haze near={S.haze[0]} far={S.haze[1]} />
          <Daylight mode={shadowMode} shotId={beat.id} bounds={S.bounds} center={S.center} interior={S.interior} intensity={S.light} />
          <SetMeshes make={S.make} mode={shadowMode} id={beat.set} />
          {actors.map(({ a, s }) => <Puppet3D key={a.id} def={defs[a.id]} pose={s.pose} p={[s.pos[0], s.pos[1] + (S.ground ?? 0), s.pos[2]]} floor={s.floor + (S.ground ?? 0)} dpr={dprOf[a.id] ?? dpr} mode={cutoutMode} tint={S.tint} />)}
          {beat.set === "court" ? <HoopNet at={[COURT.hoop[0] + 0.3, 2.95 + (S.ground ?? 0) * 0, COURT.hoop[2]]} shake={shake} punch={punch} /> : null}
          {ball ? <BallSprite p={ball.p} sq={ball.sq} floor={S.ground ?? 0} spin={-(t - (beat.ball?.t ?? 0)) * 9} /> : null}
          <ShotCamera k={ck} />
          <RenderOnce f={f} />
        </ThreeCanvas>
      ) : null}
      {!is3D ? (beat.insert ?? []).map((ins, i) => t >= ins.t0 && t < ins.t1 ? (ins.kind === "sneaker_macro"
        ? <MacroPropInsert key={i} t={t - ins.t0} dur={ins.t1 - ins.t0} w={w} h={h} /> : <CrossSectionDiagram key={i} t={t - ins.t0} w={w} h={h} />) : null) : null}
      {overlays ? <>
        <Vignette strength={is3D ? 0.28 : 0.2} />
        {is3D ? <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
          {(beat.vfx ?? []).map((v, i) => {
            if (v.kind === "speed") { const s0 = actors[0]; if (!s0 || t < v.t0 || t > v.t1) return null; const p: V3 = [s0.s.pos[0], s0.s.pos[1] + 0.85, s0.s.pos[2]], q = proj(p);
              return <g key={i} opacity={Math.min(1, (t - v.t0) / 0.25, (v.t1 - t) / 0.2)}><SpeedLines x={q.x} y={q.y} t={t} s={metre(p)} dir={v.dir} /></g>; } // eased in/out, never a pop
            if (v.kind === "sparkle") { if (t < v.t0 || t > v.t1) return null; const q = proj(v.at); return <Sparkles key={i} x={q.x} y={q.y} t={t - v.t0} s={metre(v.at)} />; }
            const q = proj(v.at), s = metre(v.at) * (v.size ?? 1);
            return v.kind === "ring" ? <ImpactRing key={i} x={q.x} y={q.y} t={t - v.t} s={s} /> : <DustPuffs key={i} x={q.x} y={q.y} t={t - v.t} s={s} seed={i + 1} />;
          })}
        </svg> : null}
        {(beat.badges ?? []).map((b, i) => { const ac = actors.find((x) => x.a.id === b.actor); if (!ac) return null;
          const d = defs[ac.a.id], top: V3 = [ac.s.pos[0], ac.s.pos[1] + (d.top ?? 1.05) * WORLD_FIG_H * d.scale + 0.14, ac.s.pos[2]], q = proj(top);
          return <RoleBadge key={i} name={b.name} role={b.role} color={b.color} t={t - b.t} x={q.x} y={q.y} w={w} h={h} />; })}
        {(beat.captions ?? []).map((c, i) => <CaptionBar key={i} text={c.text} t={t} t0={c.t0} t1={c.t1} w={w} h={h} />)}
        {beat.title ? <TitleBadge text={beat.title.text} sub={beat.title.sub} t={t - beat.title.t} w={w} h={h} /> : null}
      </> : null}
    </AbsoluteFill>
  );
};
