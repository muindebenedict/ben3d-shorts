// Check pictures for look v2 (workflow look2-h25.yml, jobs: scripts/h25-look2-jobs.mjs). Every shot takes `lookV2`, so the same frame can be drawn OLD (false) and NEW.
//   Look2Shots <group>   beats of 30 frames, judged at n * 30 + 20: cast, vday, vnight, glass, moods, shadow
//   Look2Strip           flat figures side by side: Stick3D v8 and "You", the normal ink line against the opt-in cut-out edge
//   Look2Legacy <shot>   Stick3D vehicles, the GLB sedan, the evening sky and the asphalt set, with the new picture step as an option; from frame 10 on their glass and plates from near
//   Look2Acting          3 s: eyes lead, head 2 frames later, 2-frame blink, head pop, brows overshoot
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Hybrid25DStage } from "../Stage";
import type { StageProps } from "../Stage";
import type { Beat } from "../showcase";
import { castPresets } from "../characters";
import { castOf } from "../roles";
import { canvasOf, drawCharacter } from "../rig2d";
import { resolveActor } from "../performance";
import type { ActorTrack } from "../performance";
import { CANVAS_W } from "../metrics";
import { INK } from "../palette";
import { setH25Style } from "../style";
import { act, chain, ride, still, V, VGROUP } from "../Kit3Check";
import * as K from "../kit3";
import type { Card2 } from "./card2";
import { cutout2d, withCard } from "./card2";
import { flight2 } from "./flight2";
import type { LookV2, Mood2Id } from "./presets2";
import { lookOf, moodOfBand, MOODS2 } from "./presets2";
import { LIGHT } from "../lighting";
import { LookPost } from "./post2";
import type { Look } from "../../style/puppet";
import { drawPuppet, INK8, setPuppetStyle } from "../../style/puppet";
import { ModelGLB, MoodLights, PBRSurface, SceneHDRI, setStyleV9, UNITS_PER_M } from "../../style/kit";
import { Cam } from "../../style/extra";
import { Box } from "../../style/toon";
import * as THREE from "three";
import type { V3 } from "../runtime";
import { RaceCar, Sedan, TruckCab } from "../../style/vehicles";

const useInter = () => { const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter")); useEffect(() => { Promise.all(["800", "900"].map((k) => document.fonts.load(`${k} 40px Inter`))).catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]); return ready; };
type Shot = Omit<Beat, "from" | "dur">;

/** everything the flat card can do, at once: only for the check sheet, no video starts from this */
export const ALL_CARD: Card2 = { edge: 5, rim: 0.9, satin: 0.9, hairShadow: 0.8, lod: true, reach: true, wall: 0.12, face: "ellipsoid" };
const one = (id: string, x: number, key: Parameters<typeof act>[2], tr: Partial<ActorTrack> = {}): ActorTrack => act(id, V(x), key, tr);
const FIVE = ["you", "mother", "father", "extra3_4", "granny"], five = (view: "front" | "three_quarter" | "side_profile"): ActorTrack[] => FIVE.map((id, i) => one(id, (i - 2) * 0.95, { view, facing: 1, expr: ["content", "amused", "calm", "curious", "smirk"][i], arms: (["relaxed", "hips", "relaxed", "offer", "relaxed"] as const)[i] }));
const day = K.place3("street3");
const CAST: Shot[] = [
  { id: "front", ...day, cam: still({ pos: V(0, 1.15, 6.2), look: V(0, 0.86, 0), fov: 34 }), actors: five("front") },
  { id: "turned", ...day, cam: still({ pos: V(0, 1.15, 6.2), look: V(0, 0.86, 0), fov: 34 }), actors: five("side_profile") },
  { id: "close", ...day, cam: still({ pos: V(0.05, 1.18, 2.3), look: V(0.05, 1.12, 0), fov: 34 }), actors: [one("you", -0.36, { view: "three_quarter", facing: 1, expr: "curious" }), one("mother", 0.5, { view: "three_quarter", facing: -1, expr: "amused" })] },
  { id: "wide", ...day, cam: still({ pos: V(0, 2.6, 17), look: V(0, 1.7, 0), fov: 38 }), actors: five("three_quarter") },
  { id: "reach", ...day, look2: { card: { reach: true } }, cam: still({ pos: V(0.55, 1.12, 2.9), look: V(0.2, 0.95, 0), fov: 38 }), actors: [one("you", 0, { view: "three_quarter", facing: 1, expr: "delighted", arms: "offer" }, { act2: { keys: [{ t: 0.1, dur: 0.3, grow: 0.45, toward: 0.42 }] } })] },
  { id: "walk", ...day, look2: { feet: true }, cam: still({ pos: V(0, 0.9, 5.2), look: V(0, 0.75, 0), fov: 34 }), actors: [act("you", V(0), { view: "side_profile", facing: 1, expr: "content" }, { mode: "walk", path: [{ t: 0, p: V(-0.9) }, { t: 1, p: V(0.4) }] }), act("mother", V(0), { view: "side_profile", facing: 1, expr: "calm" }, { mode: "walk", path: [{ t: 0, p: V(-2.4, 0, -0.5) }, { t: 1, p: V(-1.2, 0, -0.5) }] })] },
  { id: "options", ...day, look2: { card: ALL_CARD }, cam: still({ pos: V(0.4, 1.15, 4.6), look: V(0, 0.92, 0), fov: 34 }), actors: five("three_quarter").slice(0, 4).map((a, i) => ({ ...a, path: [{ t: 0, p: V((i - 1.5) * 0.95) }] })) },
];
/** every vehicle of the kit from the front quarter: windshield, side glass, lamps, paint, stickers */
const vehicles = (night: boolean, near?: (cam: { pos: V3; look: V3; fov: number }, i: number) => { pos: V3; look: V3; fov: number }): Shot[] => VGROUP.map((g, gi) => { const S = g.length > 1 ? 2.0 : 0, L = Math.max(...g.map((v) => K.VEHICLES3[v].L)), H = Math.max(1.5, ...g.map((v) => K.VEHICLES3[v].H)), R = g.map((v, i) => ride(v, (i - (g.length - 1) / 2) * S, 2.2, 0, i)), D = g.length > 1 ? 7.6 : L * 0.72 + H * 0.9 + 1.6, C = { pos: V(D * 0.62, 0.75 + H * 0.5, 2.2 + D * 0.8), look: V(L * 0.04, H * 0.46, 2.2), fov: 40 };
  return { id: g.join("+"), ...K.place3(night ? "street3_night" : "street3"), cam: still(near && gi < FRONT.length ? near(C, gi) : C), items: R.map((r) => ({ ...r.it, night })), actors: R.flatMap((r) => r.ac.slice(0, g.length > 1 ? 1 : 4)) }; });
/** the same place through a longer lens, aimed at a point (u, v) of its picture: `zoom` 0.5 shows half of its height */
const tele = (pos: V3, look: V3, fov: number, aspect: number, u: number, v: number, zoom: number): { pos: V3; look: V3; fov: number } => { const P = new THREE.Vector3(...pos), f = new THREE.Vector3(...look).sub(P), D = f.length(), t = Math.tan((fov * Math.PI) / 360); f.normalize(); const r = f.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), up = r.clone().cross(f), d = f.clone().addScaledVector(r, (2 * u - 1) * t * aspect).addScaledVector(up, (1 - 2 * v) * t).normalize().multiplyScalar(D).add(P);
  return { pos, look: [d.x, d.y, d.z], fov: (Math.atan(t * zoom) * 360) / Math.PI }; };
/** windshield, side glass, lamps and number plate of every closed vehicle: where they are in the picture of `vehicles` */
const FRONT: [number, number][] = [[0.573, 0.5], [0.597, 0.513], [0.587, 0.504], [0.585, 0.504], [0.587, 0.513], [0.59, 0.52], [0.597, 0.543], [0.607, 0.51], [0.636, 0.53], [0.633, 0.53], [0.621, 0.517], [0.7, 0.496], [0.653, 0.526], [0.7, 0.483]];
const GLASS: Shot[] = vehicles(false, (c, i) => tele(c.pos, c.look, c.fov, 16 / 9, ...FRONT[i], 0.5)).slice(0, FRONT.length).map((s) => ({ ...s, id: `glass_${s.id}` }));
/** the same street in every named mood, plus two rooms at night. OLD has no moods: it shows the light of the set */
const crowd = (z = 0): ActorTrack[] => [act("you", V(-1.1, 0, z), { expr: "curious", facing: 1 }), act("mother", V(0.2, 0, z), { expr: "calm", facing: -1, arms: "hips" }), act("extra3_4", V(1.6, 0, z - 0.4), { expr: "worried", facing: -1 })];
const mood = (m: Mood2Id, set = "street3", more: Partial<Shot> = {}): Shot => ({ id: m === "roomNight" ? `${m}_${set}` : m, ...K.place3(set), look2: { mood: m }, actors: crowd(), ...(set.startsWith("street") ? { items: [{ ...ride("taxi", 2.9, -0.9).it, siren: false, night: set.endsWith("night") }] } : {}), ...more });
const MOOD: Shot[] = [mood("cityDay"), mood("golden"), mood("street", "street3_night"), mood("roomNight", "living3_night"), mood("roomNight", "den3_night"), mood("foggy"), mood("silhouette"), mood("silhouette", "forest3")];
/** shadows of the figures on the ground, seen from a little above: they must lie exactly where the original look puts them, in every light */
const low = still({ pos: V(0.5, 2.5, 5.6), look: V(0.3, 0.45, 0), fov: 34 }), three: ActorTrack[] = [one("you", -1.1, { view: "three_quarter", facing: 1, expr: "content" }), one("mother", 0.15, { view: "front", facing: 1, arms: "hips" }), one("granny", 1.4, { view: "three_quarter", facing: -1 })];
const SHADOW: Shot[] = [
  { id: "sh_day", ...day, cam: low, actors: three },
  { id: "sh_jump", ...day, cam: low, actors: [act("you", V(-0.7, 0.45), { view: "three_quarter", facing: 1, expr: "delighted", arms: "relaxed" }, { floorY: 0 }), one("father", 0.8, { view: "side_profile", facing: -1 })] },
  { id: "sh_room", ...K.place3("living3"), cam: low, actors: three }, { id: "sh_night", ...K.place3("street3_night"), cam: low, actors: three },
  { id: "sh_golden", ...day, look2: { mood: "golden" }, cam: low, actors: three }, { id: "sh_cityDay", ...day, look2: { mood: "cityDay" }, cam: low, actors: three },
];
const GROUPS = { cast: CAST, vday: vehicles(false), vnight: vehicles(true), glass: GLASS, moods: MOOD, shadow: SHADOW } as const;
export type ShotGroup2 = keyof typeof GROUPS;
export const LOOK2_COUNT: Record<ShotGroup2, number> = { cast: 7, vday: 16, vnight: 16, glass: 14, moods: 8, shadow: 6 };
for (const g of Object.keys(GROUPS) as ShotGroup2[]) if (GROUPS[g].length !== LOOK2_COUNT[g]) throw new Error(`LOOK2_COUNT.${g} should be ${GROUPS[g].length}`);
export const Look2Shots: React.FC<{ group: ShotGroup2; lookV2?: LookV2 }> = ({ group, lookV2 }) => { const [B] = useState(() => chain(GROUPS[group] as Shot[])); return useInter() ? <Hybrid25DStage beats={B} cast={castPresets} style="v2" shadowMode="crisp" polish lookV2={lookV2} /> : null; };

// ---------- 3 s of staggered acting under one flight of the camera ----------
const L0 = 0.55, L1 = 1.55; // looks to the side, then finds out
const ACT: Beat[] = [{ id: "stagger", from: 0, dur: 90, ...day, cam: flight2([{ t: 0, pos: V(0.1, 1.16, 3.1), look: V(0.05, 1.02, 0), fov: 34 }, { t: 1.9, move: 0.6, ease: "smoother", pos: V(0.16, 1.17, 2.2), look: V(0.04, 1.1, 0), fov: 33, creep: 0.05 }], 3), cam9: flight2([{ t: 0, pos: V(0.1, 1.1, 4.2), look: V(0.0, 0.95, 0), fov: 34 }, { t: 1.9, move: 0.6, ease: "smoother", pos: V(0.16, 1.17, 2.9), look: V(0.02, 1.05, 0), fov: 33, creep: 0.05 }], 3),
  actors: [{ ...act("you", V(0), { view: "three_quarter", facing: 1, expr: "calm", arms: "relaxed" }), breathe: false, act2: { idle: 0.7, keys: [{ t: 0.05, dur: 0.1, yaw: 0.35, gaze: [0.1, 0], expr: "calm" }, { t: L0, dur: 0.32, gaze: [-0.85, 0.05], yaw: -0.45, ease: "snap" }, { t: L1, dur: 0.3, gaze: [0.6, -0.15], yaw: 0.5, ease: "snap" }, { t: L1 + 0.17, dur: 0.24, expr: "startled", brows: [{ h: 0.07, tilt: 0.12, arch: 0.4 }, { h: 0.07, tilt: 0.12, arch: 0.4 }], ease: "snap", settle: 0.16, lean: -0.05 }, { t: 2.35, dur: 0.35, expr: "amused", gaze: [0.2, 0], tilt: 0.07, lean: 0, settle: 0.09 }], blinks: [L0 + 0.1, L1 + 0.1, 2.36], pop: [{ t: L1 + 0.17, k: 1 }] } }] }];
export const Look2Acting: React.FC<Pick<StageProps, "lookV2">> = ({ lookV2 = true }) => (useInter() ? <Hybrid25DStage beats={ACT} cast={castPresets} style="v2" shadowMode="crisp" polish lookV2={lookV2} /> : null);

// ---------- flat A/B strip ----------
const JACKET: Look = { skin: "", body: "#ff7a29", outfit: "hoodie", hair: "short", hairColor: "#3b2416" };
const H25: { label: string; card?: Card2; edge?: number }[] = [{ label: "You: normal (default)" }, { label: "edge 3 (subtle)", edge: 3 }, { label: "edge 6", edge: 6 }, { label: "rim + satin + hair shadow", card: { rim: 0.9, satin: 0.9, hairShadow: 0.8 } }, { label: "round face projection", card: { face: "ellipsoid" } }];
const S3: { label: string; edge?: number }[] = [{ label: "Stick3D v8 (default)" }, { label: "edge 3 (subtle)", edge: 3 }, { label: "edge 6", edge: 6 }];
export const Look2Strip: React.FC = () => { setH25Style("v2", true, false, true); setPuppetStyle("v8"); const ref = useRef<HTMLCanvasElement>(null), ok = useInter();
  useLayoutEffect(() => { if (!ok) return; const g = ref.current!.getContext("2d")!; g.fillStyle = "#EFE8DA"; g.fillRect(0, 0, 2400, 1900); const label = (s: string, x: number, y: number) => { g.fillStyle = "#271B52"; g.font = "800 26px Inter"; g.textAlign = "center"; g.fillText(s, x, y); };
    S3.forEach((q, i) => { const cv = document.createElement("canvas"), H = 760, W = Math.round((H * 2) / 3); cv.width = W; cv.height = H; drawPuppet(cv.getContext("2d")!, W, H, JACKET, { mood: "smile", lightDir: 1, t: 10 }); if (q.edge) cutout2d(cv, (q.edge * H) / 1000, INK8, { hairY: H * 0.24 }); const x = 400 + i * 800; g.drawImage(cv, x - W / 2, 40); label(q.label, x, 850); });
    const d = castOf("you"), k = canvasOf(d); (["three_quarter", "side_profile"] as const).forEach((view, r) => H25.forEach((q, i) => { const cv = document.createElement("canvas"); cv.width = CANVAS_W; cv.height = k.h; const s = resolveActor({ id: "x", mode: "stand", breathe: false, path: [{ t: 0, p: [0, 0, 0] }], keys: [{ t: 0, view, facing: r ? -1 : 1, expr: "content", arms: "relaxed" }] }, 1.2, { scale: d.scale, hipY: d.P.hipY, leg: d.P.thigh + d.P.shin }); withCard(q.card, () => drawCharacter(cv.getContext("2d")!, d, s.pose)); if (q.edge) cutout2d(cv, q.edge, INK, { hairY: k.foot - 700 * d.scale }); const z = 470 / 900, x = 240 + i * 480; g.drawImage(cv, x - (CANVAS_W * z) / 2, 880 + r * 500 + 440 - k.foot * z, CANVAS_W * z, k.h * z); label(q.label, x, 880 + r * 500 + 478); })); }, [ok]);
  return <AbsoluteFill><canvas ref={ref} width={2400} height={1900} style={{ width: 2400, height: 1900 }} /></AbsoluteFill>; };

// ---------- Stick3D vehicles, the GLB sedan, the evening sky and the asphalt set ----------
const road = (y = 0) => <><PBRSurface tex="textures/asphalt-02" s={[80, 40]} p={[0, y, 0]} tile={2 * UNITS_PER_M} />{[-24, -16, -8, 0, 8, 16].map((x) => <Box key={x} p={[x, y + 0.012, 5.6]} s={[4, 0.02, 0.26]} color="#f4f1e6" line={1.5} />)}</>;
const CARS: { cam: [[number, number, number], [number, number, number], number]; el: () => React.ReactNode }[] = [
  { cam: [[5.4, 2.9, 13.2], [0.1, 1.6, 0], 42], el: () => <ModelGLB src="models/fairheaven-lt80-sedan.glb" fit={{ length: 4.7 * UNITS_PER_M }} p={[-0.4, 0, -0.8]} yaw={0.62} /> },
  { cam: [[5.6, 4.2, 7.4], [0, 0.8, 0], 44], el: () => <RaceCar p={[0, 0, 0]} yaw={-0.35} steer={0.25} /> },
  { cam: [[12.5, 5.6, 14.0], [0.3, 1.8, 0], 42], el: () => <Sedan p={[0, 0, 0]} yaw={-0.35} color="#2f6bff" windowDown={[0.4, 0]} /> },
  { cam: [[-17, 9.5, 19], [-5.2, 2.6, 0], 44], el: () => <TruckCab p={[0, 0, 0]} yaw={0} color="#e5483f" body="flatbed" driver={-1} /> },
  { cam: [[11, 7.5, 17.5], [-4.6, 3.0, 0], 46], el: () => <TruckCab p={[0, 0, 0]} yaw={0} body="box" driver={-1} /> },
];
/** glass and plates of the cars from near: [car, u, v, zoom] */
const NEAR: [number, number, number, number][] = [[0, 0.488, 0.543, 0.42], [0, 0.644, 0.553, 0.24], [2, 0.519, 0.526, 0.36], [3, 0.637, 0.416, 0.4], [4, 0.619, 0.515, 0.45]];
/** frame = car, + 5 = the same at night, 10 to 14 = from near, 15 to 19 = from near at night */
export const Look2Legacy: React.FC<{ lookV2?: LookV2 }> = ({ lookV2 }) => { setStyleV9(); const f = useCurrentFrame(), near = f >= 10 ? NEAR[f % 5] : null, C = CARS[near ? near[0] : f % 5], lens = near ? tele(...C.cam, 16 / 9, near[1], near[2], near[3]) : { pos: C.cam[0], look: C.cam[1], fov: C.cam[2] }, night = f % 10 >= 5, L = lookOf(lookV2), m = night ? MOODS2.street : moodOfBand(LIGHT.golden), band = { ...m.band, fogNear: 200, fogFar: 900 };
  return <AbsoluteFill style={{ background: night ? "#141a3a" : "#ffb46a" }}><ThreeCanvas width={1280} height={720} camera={{ fov: 46, position: [0, 2, 8], near: 0.1, far: 400 }} gl={{ antialias: true }}>
    <Cam t={0} keys={[{ t: 0, ...lens }]} /><MoodLights mood={night ? "nightMoon" : "golden"} key={0.8} /><SceneHDRI src="hdris/evening-road-01-puresky.hdr" background intensity={night ? 0.16 : 0.9} bgIntensity={night ? 0.08 : 0.85} rotation={1.2} />
    {road()}{C.el()}{L ? <LookPost look={L} mood={{ ...m, band, fogLen: 400, sat: 1.05 }} own lookAt={lens.look} w={1280} h={720} /> : null}
  </ThreeCanvas></AbsoluteFill>; };
