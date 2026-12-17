import React from "react";
import { Composition } from "remotion";
import "@fontsource/inter/900.css";
import "@fontsource/nunito/900.css"; // v9 rounded caption face
import { Main } from "./Main";
import { NvidiaV4 } from "./videos/NvidiaV4";
import { MenVanish } from "./videos/MenVanish";
import { StyleV6, PuppetLineup } from "./videos/StyleCheckV6";
import { CastCheck, CastLineup, BrandSheet, FigureHero } from "./videos/CastCheckV7";
import { StyleV8, PuppetLineupV8, FigureHeroLegacy, PropSheetV8 } from "./videos/StyleCheckV8";
import { PuppetLineupV9, StyleV9, PropSheetV9, AssetCheckV9 } from "./videos/StyleCheckV9";
import { BulbousBow } from "./videos/BulbousBow";
import { MotionCheckV10 } from "./videos/MotionCheckV10";
import { FIGURES } from "./style/figures";
import { Longform16x9, longformMetadata, LONGFORM_DEFAULT_FRAMES } from "./videos/Longform16x9";
import { Short9x16, shortMetadata, SHORT_DEFAULT_FRAMES } from "./videos/Short9x16";
// DURATION: set durationInFrames = ceil(voiceover_seconds * 30). Use --props or edit per video.
export const Root: React.FC = () => <>
  <Composition id="Main" component={Main} width={720} height={1280} fps={30} durationInFrames={60} />
  <Composition id="NvidiaV4" component={NvidiaV4} width={720} height={1280} fps={30} durationInFrames={661} />
  <Composition id="MenVanish" component={MenVanish} width={720} height={1280} fps={30} durationInFrames={1320} />
  <Composition id="StyleV6" component={StyleV6} width={720} height={1280} fps={30} durationInFrames={3} />
  <Composition id="PuppetLineup" component={PuppetLineup} width={1440} height={1280} fps={30} durationInFrames={1} />
  <Composition id="CastCheck" component={CastCheck} width={720} height={1280} fps={30} durationInFrames={3} />
  <Composition id="CastLineup" component={CastLineup} width={1440} height={1280} fps={30} durationInFrames={1} />
  <Composition id="BrandSheet" component={BrandSheet} width={1440} height={1280} fps={30} durationInFrames={1} />
  <Composition id="FigureHero" component={FigureHero} width={720} height={1280} fps={30} durationInFrames={FIGURES.length} />
  <Composition id="StyleV8" component={StyleV8} width={720} height={1280} fps={30} durationInFrames={4} />
  <Composition id="PuppetLineupV8" component={PuppetLineupV8} width={1440} height={1280} fps={30} durationInFrames={1} />
  <Composition id="PropSheetV8" component={PropSheetV8} width={720} height={1280} fps={30} durationInFrames={2} />
  <Composition id="FigureHeroLegacy" component={FigureHeroLegacy} width={720} height={1280} fps={30} durationInFrames={FIGURES.length} />
  <Composition id="PuppetLineupV9" component={PuppetLineupV9} width={1440} height={1280} fps={30} durationInFrames={1} />
  <Composition id="StyleV9" component={StyleV9} width={720} height={1280} fps={30} durationInFrames={3} />
  <Composition id="PropSheetV9" component={PropSheetV9} width={720} height={1280} fps={30} durationInFrames={5} />
  <Composition id="AssetCheckV9" component={AssetCheckV9} width={720} height={1280} fps={30} durationInFrames={1} />
  <Composition id="BulbousBow" component={BulbousBow} width={720} height={1280} fps={30} durationInFrames={1811} />
  <Composition id="MotionCheckV10" component={MotionCheckV10} width={540} height={960} fps={30} durationInFrames={90} />
  {/* Cloud-rendered episodes (GitHub Actions). Duration comes from calculateMetadata: totalFrames prop > audioDurationSec > public/audio/episode.mp3 > default. */}
  <Composition id="Longform16x9" component={Longform16x9} width={1920} height={1080} fps={30} durationInFrames={LONGFORM_DEFAULT_FRAMES} defaultProps={{ title: "Episode 01" }} calculateMetadata={longformMetadata} />
  <Composition id="Short9x16" component={Short9x16} width={1080} height={1920} fps={30} durationInFrames={SHORT_DEFAULT_FRAMES} defaultProps={{ title: "Short 01" }} calculateMetadata={shortMetadata} />
</>;
