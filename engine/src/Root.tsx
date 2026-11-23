import React from "react";
import { Composition } from "remotion";
import "@fontsource/inter/900.css";
import { Main } from "./Main";
import { NvidiaV4 } from "./videos/NvidiaV4";
import { MenVanish } from "./videos/MenVanish";
import { StyleV6, PuppetLineup } from "./videos/StyleCheckV6";
import { CastCheck, CastLineup, BrandSheet, FigureHero } from "./videos/CastCheckV7";
import { StyleV8, PuppetLineupV8, FigureHeroLegacy, PropSheetV8 } from "./videos/StyleCheckV8";
import { FIGURES } from "./style/figures";
import { OrbitProps } from "./videos/OrbitPropCheck";
import { OrbitAI, ORBIT_AI_FRAMES } from "./videos/OrbitAI";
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
  <Composition id="OrbitAI" component={OrbitAI} width={720} height={1280} fps={30} durationInFrames={ORBIT_AI_FRAMES} />
  <Composition id="OrbitProps" component={OrbitProps} width={720} height={1280} fps={30} durationInFrames={5} />
</>;
