// "Every woman on Earth vanished" — 13 scenes, 9:16 720x1280 30fps, 44.58 s voiceover (trimmed). Scenes live in videos/womenVanish/.
// S1  station concourse 06:13 -> 06:14, every woman vanishes (coffee, phone, rolling suitcase), board flips to HUMANITY / EXTINCTION countdown.
// S2  whip pan right->left: bus-stop bubble freezes mid-word, driver vanishes and car drifts, pilot vanishes over the clouds.
// S3  hospital corridor: red beacons spin, three nurses walking toward camera vanish mid-stride, crash cart coasts, doctor jumps back.
// S4  classroom from the ceiling corner: unfinished chalk sentence, dropped chalk, silent kids, ticking clock.
// S5  sky full of airliners -> rush to one cockpit, the captain vanishes, the whole fleet tips nose-down.
// S6  noon at the hospital: low angle, sun overhead, rooftop HEALTHCARE letters collapse one by one.
// S7  warehouse high angle: conveyor of FOOD/MEDS boxes stalls, boxes pile up, warning light, empty forklift.
// S8  ICU orbit: one doctor between ringing monitors, BEDS FREE 0 board.
// S9  dolly-zoom on a man juggling role hats (nurse, pilot, teacher) in front of a HELP WANTED wall.
// S10 cliff edge: men hold the rope of a hanging SOCIETY platform; strands snap, it drops and holds, barely.
// S11 Tokyo night lab: DNA hologram, team of geneticists, frost creeps over the window at "chilling".
// S12 cryo hall: crane up to an endless field of tanks, glide past SPERM / EGGS / EMBRYOS zones.
// S13 space: one glowing embryo vial in front of Earth, womb scan finds 0, light fades.
import React from "react";
import { AbsoluteFill, useCurrentFrame, Audio, staticFile } from "remotion";
import { Grade, clamp } from "../style/kit";
import { Captions } from "../Main";
import { Scene } from "./womenVanish/common";
import { S1, S2, S3 } from "./womenVanish/A";
import { S4, S5, S6, S7, S8 } from "./womenVanish/B";
import { S9, S10, S11, S12, S13 } from "./womenVanish/C";

export const CUTS = [0, 6.45, 9.05, 14.25, 16.30, 19.05, 21.85, 23.40, 25.60, 28.05, 30.30, 34.30, 41.15, 44.67];
const TINT = ["rgba(255,140,90,.05)", "rgba(80,170,255,.04)", "rgba(40,200,180,.05)", "rgba(255,210,90,.06)", "rgba(80,120,255,.06)", "rgba(255,230,120,.05)", "rgba(255,150,40,.06)", "rgba(40,200,220,.06)", "rgba(255,80,160,.06)", "rgba(60,40,140,.10)", "rgba(120,60,255,.09)", "rgba(80,200,255,.08)", "rgba(20,30,120,.12)"];
export const WomenVanish: React.FC = () => {
  const f = useCurrentFrame(), t = f / 30;
  const si = Math.max(0, CUTS.findIndex((c, i) => t >= c && t < (CUTS[i + 1] ?? 99)));
  const alarm = t > 9.1 && t < 13.2 ? (0.5 + 0.5 * Math.sin(t * 12)) * (1 - clamp((t - 12.6) / 0.6)) : 0;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Audio src={staticFile("mix.wav")} />
      <Scene first start={CUTS[0]} end={CUTS[1]} bg="#ffb48a">{(c) => <S1 {...c} />}</Scene>
      <Scene start={CUTS[1]} end={CUTS[2]} bg="#7fc4ff" trans="whip">{(c) => <S2 {...c} />}</Scene>
      <Scene start={CUTS[2]} end={CUTS[3]} bg="#cfe9e3" trans="flash">{(c) => <S3 {...c} />}</Scene>
      <Scene start={CUTS[3]} end={CUTS[4]} bg="#f2d98a" trans="drop">{(c) => <S4 {...c} />}</Scene>
      <Scene start={CUTS[4]} end={CUTS[5]} bg="#7a3a9a" trans="wipe">{(c) => <S5 {...c} />}</Scene>
      <Scene start={CUTS[5]} end={CUTS[6]} bg="#5aaeff" trans="flash">{(c) => <S6 {...c} />}</Scene>
      <Scene start={CUTS[6]} end={CUTS[7]} bg="#a9adb8" trans="whip">{(c) => <S7 {...c} />}</Scene>
      <Scene start={CUTS[7]} end={CUTS[8]} bg="#7fd0c8" trans="zoom">{(c) => <S8 {...c} />}</Scene>
      <Scene start={CUTS[8]} end={CUTS[9]} bg="#c9506e" trans="whip">{(c) => <S9 {...c} />}</Scene>
      <Scene start={CUTS[9]} end={CUTS[10]} bg="#140a3a" trans="drop">{(c) => <S10 {...c} />}</Scene>
      <Scene start={CUTS[10]} end={CUTS[11]} bg="#0a0a2e" trans="iris">{(c) => <S11 {...c} />}</Scene>
      <Scene start={CUTS[11]} end={CUTS[12]} bg="#0e1430" trans="flash">{(c) => <S12 {...c} />}</Scene>
      <Scene start={CUTS[12]} end={CUTS[13]} bg="#03020f" trans="zoom">{(c) => <S13 {...c} />}</Scene>
      {alarm > 0 ? <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(255,0,0,0) 45%, rgba(255,20,20,.55) 100%)", opacity: alarm * 0.8 }} /> : null}
      <Grade t={t} shaft={false} tint={TINT[si]} />
      <Captions />
      {t > 44.3 ? <AbsoluteFill style={{ background: "#000", opacity: clamp((t - 44.3) / 0.35) }} /> : null}
    </AbsoluteFill>
  );
};
