// Episode compositions for distributed cloud rendering (.github/workflows/render-longform.yml + render-short.yml).
// Longform16x9 (1920x1080) and Short9x16 (1080x1920), strictly 30 fps, share this one v10 set.
// Everything here is a pure function of the frame, so any --frames=A-B chunk renders identically on any runner.
//
// Duration (calculateMetadata), first match wins:
//   1. props.totalFrames      (the workflows always pass this, so chunk ranges and the composition always agree)
//   2. props.audioDurationSec  -> ceil(sec * 30)
//   3. public/audio/episode.mp3 duration (downloaded at CI runtime from a secret, never committed) -> ceil(sec * 30)
//   4. defaultFrames            (3600 long-form / 1800 Short: silent smoke test)
import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Easing, staticFile, useCurrentFrame, useVideoConfig, delayRender, continueRender } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { Look, setPuppetPolish } from "./puppet";
import { Person, PERSON_H, V3, MoodLights, setStyleV10, frameChar, clamp } from "./kit";
import { Cam, Key } from "./extra";
import { setBillboardRes } from "./toon";
import { PlankFloor, RoomWall, FramedDoorway, BookshelfHD, PottedPlantHD, FloorLampHD, ContactShadow, Door } from "./set10";
import { BrandFonts } from "./logos";

export const EPISODE_FPS = 30; // locked: never 24
export const EPISODE_AUDIO = "audio/episode.mp3";

export type Speaker = "host" | "guest" | "none";
export type ShotName = "wide" | "host" | "guest" | "two" | "side";
export type Caption = { start: number; end: number; text: string; speaker?: Speaker };
// One beat = from t (s) until the next beat: which shot the camera holds and who is talking. Script / audio cue timings go here.
export type Beat = { t: number; shot: ShotName; speaker?: Speaker };
export type EpisodeProps = {
  totalFrames?: number;
  audioDurationSec?: number;
  title?: string;
  captions?: Caption[];
  beats?: Beat[]; // explicit cue sheet; else derived from captions with `speaker`; else a default single-pass plan
  hasAudio?: boolean; // filled in by calculateMetadata; do not pass by hand
};

const audioExists = async (): Promise<boolean> => {
  try {
    const r = await fetch(staticFile(EPISODE_AUDIO), { method: "HEAD" });
    return r.ok && Number(r.headers.get("content-length") ?? "1") > 0;
  } catch { return false; }
};

export const episodeMetadata = (defaultFrames: number): CalculateMetadataFunction<EpisodeProps> => async ({ props }) => {
  const hasAudio = await audioExists();
  const sec = (s: number) => Math.max(1, Math.ceil(s * EPISODE_FPS));
  let durationInFrames = defaultFrames;
  if (props.totalFrames && props.totalFrames > 0) durationInFrames = Math.ceil(props.totalFrames);
  else if (props.audioDurationSec && props.audioDurationSec > 0) durationInFrames = sec(props.audioDurationSec);
  else if (hasAudio) durationInFrames = sec(await getAudioDurationInSeconds(staticFile(EPISODE_AUDIO)));
  return { durationInFrames, fps: EPISODE_FPS, props: { ...props, hasAudio } };
};

/* RenderOnFrame: render the WebGL scene exactly ONCE per Remotion frame (6x faster on CPU / SwiftShader, bit-identical output).
   <ThreeCanvas> inherits R3F's frameloop="always": it re-renders on every requestAnimationFrame while Remotion prepares a frame,
   ~11 full software renders per frame of which only the last is captured. Use <ThreeCanvas frameloop="never"> with this as its
   LAST child: one render on the next animation frame (after React commit + browser layout), and Remotion waits for it via
   delayRender. Measured 1920x1080, 4 cores, concurrency 2: 1594 -> 237 ms/frame; 1080x1920: 1447 -> 229 ms/frame; all decoded
   frames identical to frameloop="always". Not for scenes whose loaders count useFrame ticks (ModelGLB): keep the default there. */
export const RenderOnFrame: React.FC<{ f: number }> = ({ f }) => {
  const advance = useThree((s) => s.advance);
  const size = useThree((s) => s.size);
  React.useLayoutEffect(() => {
    const h = delayRender(`RenderOnFrame ${f}`);
    const id = requestAnimationFrame(() => { advance(performance.now()); continueRender(h); });
    return () => { cancelAnimationFrame(id); continueRender(h); };
  }, [f, advance, size.width, size.height]);
  return null;
};

/* ---------------- cast + set ---------------- */
const host: Look = { skin: "", body: "#3f7bff", outfit: "shirt", hair: "short", hairColor: "#1b1b2a", shoe: "#1b1b2a" };
const guest: Look = { skin: "", body: "#f2ead8", outfit: "overalls", over: "#3f63a8", pattern: "tartan", patternColor: "#b8402e", hair: "spiky", hairColor: "#6b3a1e" };
const H = PERSON_H, WALL_Z = -4;
type Layout = { host: V3; guest: V3; shelf: { p: V3; w: number; h: number }; lamp: V3; plants: { p: V3; kind: "broad" | "snake"; s: number; seed: number }[]; door: Door };
// 16:9 spreads the room; 9:16 pulls the set in so the wide shot is characters + shelf + lamp, nothing sliced at the frame edge
const LAYOUT: Record<"land" | "port", Layout> = {
  land: { host: [-1.35, 0, 0], guest: [1.35, 0, 0.2], shelf: { p: [-5.3, 0, -3.62], w: 2.8, h: 5.2 }, lamp: [5.3, 0, -3.15],
    plants: [{ p: [-3.35, 0, -2.7], kind: "broad", s: 1.05, seed: 2 }, { p: [5.0, 0, -3.2], kind: "snake", s: 1.0, seed: 5 }], door: { x: 7.0, w: 2.3, h: 4.5 } },
  port: { host: [-1.0, 0, 0], guest: [1.0, 0, 0.2], shelf: { p: [-2.05, 0, -3.62], w: 2.1, h: 4.4 }, lamp: [2.95, 0, -3.4],
    plants: [{ p: [0.05, 0, -3.35], kind: "snake", s: 0.95, seed: 5 }, { p: [3.75, 0, -2.5], kind: "broad", s: 0.95, seed: 2 }], door: { x: 5.6, w: 2.3, h: 4.5 } },
};

// shot -> two camera keys over the beat (a slow dolly); framed from the layout, never a fixed loop
const shotKeys = (shot: ShotName, L: Layout, landscape: boolean, dur: number): Key[] => {
  const fov = landscape ? 38 : 50, D = Math.max(dur, 0.5);
  const hold = (a: { pos: V3; look: V3 }, b: { pos: V3; look: V3 }): Key[] => [{ t: 0, ...a, fov }, { t: D, ...b, fov }];
  if (shot === "host" || shot === "guest") {
    const who = shot === "host" ? L.host : L.guest, yaw = shot === "host" ? 0.3 : -0.3, a = frameChar(who, H, fov, landscape ? 0.62 : 0.66, yaw);
    return hold(a, { pos: [a.pos[0] + (shot === "host" ? 0.35 : -0.35), a.pos[1], a.pos[2] - 0.55], look: a.look });
  }
  if (shot === "two") return landscape ? hold({ pos: [0.3, 2.2, 9.6], look: [0, 1.95, 0] }, { pos: [-0.2, 2.15, 9.0], look: [0, 1.95, 0] })
    : hold({ pos: [0.2, 2.05, 7.6], look: [0, 2.0, 0] }, { pos: [-0.15, 2.0, 7.1], look: [0, 2.0, 0] });
  if (shot === "side") return landscape ? hold({ pos: [-5.4, 2.6, 10.6], look: [0.4, 1.85, -0.5] }, { pos: [-3.4, 2.45, 11.0], look: [0.4, 1.85, -0.5] })
    : hold({ pos: [-3.2, 2.35, 8.9], look: [0.3, 2.0, -0.5] }, { pos: [-2.3, 2.25, 8.5], look: [0.3, 2.0, -0.5] });
  // wide: characters span ~50 % of the frame height, feet ~3/4 down (9:16 keeps the lower band free for captions)
  return landscape ? hold({ pos: [0, 2.05, 11.8], look: [0, 2.05, 0] }, { pos: [0, 2.0, 10.9], look: [0, 2.0, 0] })
    : hold({ pos: [0, 1.95, 8.4], look: [0, 1.95, 0] }, { pos: [0, 1.95, 7.8], look: [0, 1.95, 0] });
};

// Beats: explicit > from speaker-tagged captions > default single pass (alternating turns of 4.5-7 s, a wide / two / side every few turns)
const h01 = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const planBeats = (durSec: number, captions: Caption[] = [], beats?: Beat[]): Beat[] => {
  if (beats && beats.length) return [...beats].sort((a, b) => a.t - b.t);
  const tagged = captions.filter((c) => c.speaker);
  if (tagged.length) {
    const out: Beat[] = []; let turn = 0;
    for (const c of tagged) { const last = out[out.length - 1]; if (last && last.speaker === c.speaker) continue;
      out.push({ t: out.length ? c.start : 0, speaker: c.speaker, shot: turn === 0 ? "wide" : turn % 4 === 3 ? "two" : c.speaker === "guest" ? "guest" : "host" }); turn++; }
    return out;
  }
  const out: Beat[] = [{ t: 0, shot: "wide", speaker: "host" }]; let t = 4.5, turn = 1;
  while (t < durSec - 2) {
    const speaker: Speaker = turn % 2 ? "guest" : "host", r = h01(turn);
    const shot: ShotName = turn % 4 === 3 ? (r < 0.34 ? "wide" : r < 0.67 ? "two" : "side") : speaker;
    out.push({ t, shot, speaker }); t += 4.5 + 2.5 * h01(turn + 50); turn++;
  }
  return out;
};

const EpisodeSet: React.FC<{ t: number; f: number; landscape: boolean; beats: Beat[]; durSec: number }> = ({ t, f, landscape, beats, durSec }) => {
  const L = LAYOUT[landscape ? "land" : "port"];
  let bi = 0; for (let i = 0; i < beats.length; i++) if (t >= beats[i].t) bi = i;
  const beat = beats[bi], bEnd = beats[bi + 1]?.t ?? durSec, st = t - beat.t, speaker = beat.speaker ?? "none";
  const hostTalks = speaker === "host", guestTalks = speaker === "guest";
  const shadow = (p: V3) => <><ContactShadow p={[p[0], 0, p[2] + 0.05]} w={1.35} d={0.6} o={0.75} /><ContactShadow p={[p[0], 0, p[2] + 0.05]} w={0.82} d={0.3} o={0.85} core /></>;
  return (<>
    <Cam t={st} keys={shotKeys(beat.shot, L, landscape, bEnd - beat.t)} />
    <MoodLights mood="officeWarm" />
    <PlankFloor w={44} d={30} z0={WALL_Z} />
    <RoomWall z={WALL_Z} x0={-22} x1={22} door={L.door} />
    <FramedDoorway door={L.door} z={WALL_Z} />
    <BookshelfHD p={L.shelf.p} w={L.shelf.w} h={L.shelf.h} rows={landscape ? 4 : 4} seed={3} />
    <FloorLampHD p={L.lamp} wallZ={WALL_Z} />
    {L.plants.map((pl, i) => <PottedPlantHD key={i} p={pl.p} kind={pl.kind} s={pl.s} seed={pl.seed} />)}
    {shadow(L.host)}{shadow(L.guest)}
    <Person p={L.host} h={H} look={host} f={f} shadow={false} action={hostTalks ? "talk" : "idle"} actT={st} actDur={bEnd - beat.t}
      pose={{ mood: "smile", talking: hostTalks, lightDir: -1, leanDeg: hostTalks ? 2 : 4, seed: 1 }} />
    <Person p={L.guest} h={H} look={guest} f={f} shadow={false} action={guestTalks ? "talk" : "idle"} actT={st} actDur={bEnd - beat.t}
      pose={{ mood: "smile", talking: guestTalks, flip: true, lightDir: -1, leanDeg: guestTalks ? 2 : 4, seed: 7 }} />
  </>);
};

const Title: React.FC<{ text: string; t: number; size: number }> = ({ text, t, size }) => {
  // frame-0 hook: fully readable on the very first frame (thumbnail / autoplay), small pop, fade out after 3 s
  const k = 1 - clamp((t - 3) / 0.5);
  if (k <= 0) return null;
  const s = 0.93 + 0.07 * Easing.out(Easing.back(2))(clamp(t / 0.5));
  return <div style={{ position: "absolute", top: "12%", left: 0, right: 0, textAlign: "center", opacity: k, transform: `scale(${s})`,
    fontFamily: "Nunito, Inter", fontWeight: 900, fontSize: size, color: "#fff", WebkitTextStroke: `${size * 0.08}px #1e1714`, paintOrder: "stroke fill" }}>{text}</div>;
};

const Captions: React.FC<{ caps: Caption[]; t: number; size: number; bottom: string }> = ({ caps, t, size, bottom }) => {
  const c = caps.find((x) => t >= x.start && t < x.end);
  if (!c) return null;
  const pop = 0.72 + 0.28 * Easing.out(Easing.back(2.4))(clamp((t - c.start) / 0.12));
  return <div style={{ position: "absolute", bottom, left: "6%", right: "6%", textAlign: "center", transform: `scale(${pop})`,
    fontFamily: "Nunito, Inter", fontWeight: 900, fontSize: size, lineHeight: 1.05, color: "#fff", WebkitTextStroke: `${size * 0.09}px #000`, paintOrder: "stroke fill" }}>{c.text}</div>;
};

export const EpisodeStage: React.FC<EpisodeProps> = ({ title, captions = [], beats, hasAudio }) => {
  setStyleV10();
  setBillboardRes(1.5);
  setPuppetPolish(true);
  const f = useCurrentFrame(), { fps, width, height, durationInFrames } = useVideoConfig(), t = f / fps, durSec = durationInFrames / fps;
  const plan = React.useMemo(() => planBeats(durSec, captions, beats), [durSec, captions, beats]);
  const landscape = width > height, u = Math.min(width, height) / 1080;
  return (
    <AbsoluteFill style={{ background: "#f3dcc0" }}>
      <BrandFonts>
        <ThreeCanvas width={width} height={height} frameloop="never" camera={{ fov: 50, position: [0, 2, 12], near: 0.1, far: 200 }} gl={{ antialias: true }}>
          <color attach="background" args={["#f3dcc0"]} />
          <EpisodeSet t={t} f={f} landscape={landscape} beats={plan} durSec={durSec} />
          <RenderOnFrame f={f} />
        </ThreeCanvas>
        {title ? <Title text={title} t={t} size={(landscape ? 96 : 110) * u} /> : null}
        <Captions caps={captions} t={t} size={(landscape ? 64 : 96) * u} bottom={landscape ? "8%" : "28%"} />
      </BrandFonts>
      {hasAudio ? <Audio src={staticFile(EPISODE_AUDIO)} /> : null}
    </AbsoluteFill>
  );
};
