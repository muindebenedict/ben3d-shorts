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
import { Look } from "./puppet";
import { Person, PERSON_H, V3, MoodLights, setStyleV10, frameChar, clamp } from "./kit";
import { Cam, Key } from "./extra";
import { Floor, WallDoor, Plant, Shelf, Lamp } from "./props";
import { setBillboardRes, Box } from "./toon";
import { BrandFonts } from "./logos";

export const EPISODE_FPS = 30; // locked: never 24
export const EPISODE_AUDIO = "audio/episode.mp3";

export type Caption = { start: number; end: number; text: string };
export type EpisodeProps = {
  totalFrames?: number;
  audioDurationSec?: number;
  title?: string;
  captions?: Caption[];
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
const H = PERSON_H;
const HOST: V3 = [-1.35, 0, 0], GUEST: V3 = [1.35, 0, 0.2];
const SHOT = 6; // seconds per camera shot; cycles for any episode length
const TURN = 4; // seconds per speaking turn

const shotKeys = (i: number, landscape: boolean): Key[] => {
  const fov = landscape ? 38 : 50;
  const wideZ = landscape ? 12.5 : 13.5;
  switch (i % 4) {
    case 0: return [{ t: 0, pos: [0, 2.3, wideZ], look: [0, 1.9, 0], fov }, { t: SHOT, pos: [0, 2.2, wideZ - 1.6], look: [0, 1.9, 0], fov }];
    case 1: { const a = frameChar(HOST, H, fov, landscape ? 0.62 : 0.7, 0.3); return [{ t: 0, ...a }, { t: SHOT, ...a, pos: [a.pos[0] + 0.4, a.pos[1], a.pos[2] - 0.6] }]; }
    case 2: { const a = frameChar(GUEST, H, fov, landscape ? 0.62 : 0.7, -0.3); return [{ t: 0, ...a }, { t: SHOT, ...a, pos: [a.pos[0] - 0.4, a.pos[1], a.pos[2] - 0.6] }]; }
    default: return [{ t: 0, pos: [-5.5, 2.6, wideZ - 2], look: [0.3, 1.8, 0], fov }, { t: SHOT, pos: [-3.2, 2.4, wideZ - 1.5], look: [0.3, 1.8, 0], fov }];
  }
};

const EpisodeSet: React.FC<{ t: number; f: number; landscape: boolean }> = ({ t, f, landscape }) => {
  const shot = Math.floor(t / SHOT), st = t - shot * SHOT;
  const hostTalks = Math.floor(t / TURN) % 2 === 0, turnT = t % TURN;
  return (<>
    <Cam t={st} keys={shotKeys(shot, landscape)} />
    <MoodLights mood="officeWarm" />
    <Floor kind="plank" a="#8a4a28" b="#7a3f22" unit={2} w={40} d={40} />
    <WallDoor z={-4} W={40} kind="wood" a="#b2713d" b="#a2662f" door={{ x: 6.2, w: 2.4, h: 4.2 }} base="#5a2e18" />
    <Box p={[0, 11, -4.1]} s={[40, 9, 0.2]} color="#a2662f" line={2} />{/* upper wall: tall 9:16 frames see above the door wall */}
    <Box p={[0, 6.55, -3.9]} s={[40, 0.22, 0.3]} color="#5a2e18" line={2} />
    <Shelf p={[-5.2, 0, -3.6]} w={3} seed={2} />
    <Lamp p={[3.6, 0, -2.6]} />
    <Plant p={[-3.4, 0, -2.8]} />
    <Plant p={[4.8, 0, -3]} s={1.2} />
    <Person p={HOST} h={H} look={host} f={f} action="talk" actT={turnT} actDur={TURN}
      pose={{ mood: "smile", talking: hostTalks, lightDir: -1 }} />
    <Person p={GUEST} h={H} look={guest} f={f} action="talk" actT={turnT} actDur={TURN}
      pose={{ mood: hostTalks ? "focus" : "smile", talking: !hostTalks, flip: true, lightDir: -1 }} />
  </>);
};

const Title: React.FC<{ text: string; t: number; size: number }> = ({ text, t, size }) => {
  const k = clamp(t / 0.5) * (1 - clamp((t - 3) / 0.5));
  if (k <= 0) return null;
  const s = 0.8 + 0.2 * Easing.out(Easing.back(2))(clamp(t / 0.5));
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

export const EpisodeStage: React.FC<EpisodeProps> = ({ title, captions = [], hasAudio }) => {
  setStyleV10();
  setBillboardRes(1.5);
  const f = useCurrentFrame(), { fps, width, height } = useVideoConfig(), t = f / fps;
  const landscape = width > height, u = Math.min(width, height) / 1080;
  return (
    <AbsoluteFill style={{ background: "#f3dcc0" }}>
      <BrandFonts>
        <ThreeCanvas width={width} height={height} frameloop="never" camera={{ fov: 50, position: [0, 2, 12], near: 0.1, far: 200 }} gl={{ antialias: true }}>
          <color attach="background" args={["#f3dcc0"]} />
          <EpisodeSet t={t} f={f} landscape={landscape} />
          <RenderOnFrame f={f} />
        </ThreeCanvas>
        {title ? <Title text={title} t={t} size={(landscape ? 96 : 110) * u} /> : null}
        <Captions caps={captions} t={t} size={(landscape ? 64 : 96) * u} bottom={landscape ? "8%" : "28%"} />
      </BrandFonts>
      {hasAudio ? <Audio src={staticFile(EPISODE_AUDIO)} /> : null}
    </AbsoluteFill>
  );
};
