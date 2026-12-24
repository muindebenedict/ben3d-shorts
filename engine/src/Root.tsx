import { CastLineup as H25CastLineup } from "./hybrid25d/CastLineup";
import { KitCheck } from "./hybrid25d/KitCheck";
import type { LookV2 } from "./hybrid25d/look2/presets2";
import { Look2Acting, Look2Legacy, Look2Shots, Look2Strip, LOOK2_COUNT, ShotGroup2 } from "./hybrid25d/look2/Look2Check";
import { Sheet3, Scene3, SHEET_PAGES3, SCENE_COUNT3, SceneKind3 } from "./hybrid25d/Kit3Check";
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
import { CastTurnaround, ExpressionSheet, HandSheet, RoleLineup } from "./hybrid25d/CastSheet";
import { CrowdBench } from "./hybrid25d/bench";
import { Hybrid25D16x9 } from "./videos/Hybrid25D16x9";
import { Hybrid25D9x16 } from "./videos/Hybrid25D9x16";
import { Hybrid25DV2 } from "./videos/Hybrid25DV2";
import { FrictionAct1 } from "./videos/FrictionAct1";
import { ACT1_FRAMES } from "./episodes/friction/act1";
import { FrictionAct2, CutawayCheck } from "./videos/FrictionAct2";
import { ACT2_FRAMES } from "./episodes/friction/act2";
import { FrictionAct3 } from "./videos/FrictionAct3";
import { FrictionAct4 } from "./videos/FrictionAct4";
import { FrictionAct5 } from "./videos/FrictionAct5";
import { ACT3_FRAMES } from "./episodes/friction/act3";
import { ACT4_FRAMES } from "./episodes/friction/act4";
import { ACT5_FRAMES } from "./episodes/friction/act5";
import { CamDemoStory } from "./episodes/camdemo/CamDemo";
import { STORY_FRAMES } from "./episodes/camdemo/beats";
import { LateAct1, LateAct2, LateAct3, LateAct4, LateAct5, LateCastLineup, LateHandSheet } from "./episodes/late/Late";
import { ACT1_FRAMES as LATE1_FRAMES } from "./episodes/late/act1";
import { ACT2_FRAMES as LATE2_FRAMES } from "./episodes/late/act2";
import { ACT3_FRAMES as LATE3_FRAMES } from "./episodes/late/act3";
import { ACT4_FRAMES as LATE4_FRAMES } from "./episodes/late/act4";
import { ACT5_FRAMES as LATE5_FRAMES } from "./episodes/late/act5";
import { SHOWCASE_V2_FRAMES } from "./hybrid25d/showcaseV2";
import { SHOWCASE_FRAMES } from "./hybrid25d/showcase";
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
  {/* Hybrid25D v1 (separate engine: engine/src/hybrid25d, skill .claude/skills/hybrid-25d) */}
  <Composition id="Hybrid25D16x9" component={Hybrid25D16x9} width={1920} height={1080} fps={30} durationInFrames={SHOWCASE_FRAMES} defaultProps={{ shadowMode: "decal" as const, cutoutMode: "blend" as const }} />
  <Composition id="Hybrid25D9x16" component={Hybrid25D9x16} width={1080} height={1920} fps={30} durationInFrames={SHOWCASE_FRAMES} defaultProps={{ shadowMode: "decal" as const, cutoutMode: "blend" as const }} />
  {/* Hybrid25D v2 QA showcase (rules/HYBRID-25D-V2-AUDIT.md) */}
  <Composition id="Hybrid25DV2-16x9" component={Hybrid25DV2} width={1920} height={1080} fps={30} durationInFrames={SHOWCASE_V2_FRAMES} defaultProps={{ shadowMode: "decal" as const, cutoutMode: "blend" as const }} />
  <Composition id="Hybrid25DV2-9x16" component={Hybrid25DV2} width={1080} height={1920} fps={30} durationInFrames={SHOWCASE_V2_FRAMES} defaultProps={{ shadowMode: "decal" as const, cutoutMode: "blend" as const }} />
  {/* Episode 1: "What If You Could Control Your Friction Every Morning?" (RULES.md, engine/src/episodes/friction) */}
  <Composition id="H25CastLineup" component={H25CastLineup} width={2880} height={2560} fps={30} durationInFrames={1} />
  <Composition id="H25KitCheck" component={KitCheck} width={1920} height={1080} fps={30} durationInFrames={90} />
  <Composition id="FrictionAct1" component={FrictionAct1} width={1920} height={1080} fps={30} durationInFrames={ACT1_FRAMES} />
  <Composition id="FrictionAct2" component={FrictionAct2} width={1920} height={1080} fps={30} durationInFrames={ACT2_FRAMES} />
  <Composition id="FrictionAct3" component={FrictionAct3} width={1920} height={1080} fps={30} durationInFrames={ACT3_FRAMES} />
  <Composition id="FrictionAct4" component={FrictionAct4} width={1920} height={1080} fps={30} durationInFrames={ACT4_FRAMES} />
  <Composition id="FrictionAct5" component={FrictionAct5} width={1920} height={1080} fps={30} durationInFrames={ACT5_FRAMES} />
  <Composition id="H25CutawayCheck" component={CutawayCheck} width={1920} height={1080} fps={30} durationInFrames={270} />
  <Composition id="H25CastTurnaround" component={CastTurnaround} width={1290} height={1840} fps={30} durationInFrames={1} />
  <Composition id="H25ExpressionSheet" component={ExpressionSheet} width={1080} height={1080} fps={30} durationInFrames={1} defaultProps={{ cast: "son" as const }} />
  <Composition id="H25HandSheet" component={HandSheet} width={1920} height={1080} fps={30} durationInFrames={1} />
  <Composition id="H25CrowdBench" component={CrowdBench} width={1920} height={1080} fps={30} durationInFrames={90} defaultProps={{ extras: true }} />
  <Composition id="H25RoleLineup" component={RoleLineup} width={2600} height={800} fps={30} durationInFrames={1} />
  {/* "In This CITY, It's FORBIDDEN to Be LATE" (engine/src/episodes/late) */}
  <Composition id="CamDemoStory" component={CamDemoStory} width={1920} height={1080} fps={30} durationInFrames={STORY_FRAMES} />
  <Composition id="LateAct1" component={LateAct1} width={1920} height={1080} fps={30} durationInFrames={LATE1_FRAMES} />
  <Composition id="LateAct2" component={LateAct2} width={1920} height={1080} fps={30} durationInFrames={LATE2_FRAMES} />
  <Composition id="LateAct3" component={LateAct3} width={1920} height={1080} fps={30} durationInFrames={LATE3_FRAMES} />
  <Composition id="LateAct4" component={LateAct4} width={1920} height={1080} fps={30} durationInFrames={LATE4_FRAMES} />
  <Composition id="LateAct5" component={LateAct5} width={1920} height={1080} fps={30} durationInFrames={LATE5_FRAMES} />
  <Composition id="LateHandSheet" component={LateHandSheet} width={1920} height={1200} fps={30} durationInFrames={1} />
  <Composition id="LateCastLineup" component={LateCastLineup} width={1920} height={1080} fps={30} durationInFrames={1} />
  {/* Hybrid25D kit 3 check sheets (rules/HYBRID-25D-V3.md) */}
  {Array.from({ length: SHEET_PAGES3 }, (_, page) => <Composition key={page} id={`H25Sheet3-${page}`} component={Sheet3} width={2600} height={1800} fps={30} durationInFrames={1} defaultProps={{ page }} />)}
  {/* look v2 check pictures (docs/look-v2-audit.md). lookV2 is off unless a job passes it */}
  {(Object.keys(LOOK2_COUNT) as ShotGroup2[]).map((group) => <React.Fragment key={group}><Composition id={`Look2Shots-${group}`} component={Look2Shots} width={1920} height={1080} fps={30} durationInFrames={LOOK2_COUNT[group] * 30} defaultProps={{ group, lookV2: false as LookV2 }} /></React.Fragment>)}
  <Composition id="Look2Strip" component={Look2Strip} width={2400} height={1900} fps={30} durationInFrames={1} />
  <Composition id="Look2Legacy" component={Look2Legacy} width={1280} height={720} fps={30} durationInFrames={20} defaultProps={{ lookV2: false as LookV2 }} />
  <Composition id="Look2Acting" component={Look2Acting} width={1920} height={1080} fps={30} durationInFrames={90} defaultProps={{ lookV2: true as LookV2 }} />
  <Composition id="Look2Acting-9x16" component={Look2Acting} width={1080} height={1920} fps={30} durationInFrames={90} defaultProps={{ lookV2: true as LookV2 }} />
  {(Object.keys(SCENE_COUNT3) as SceneKind3[]).map((kind) => <React.Fragment key={kind}><Composition id={`H25Scene3-${kind}`} component={Scene3} width={1920} height={1080} fps={30} durationInFrames={SCENE_COUNT3[kind] * 30} defaultProps={{ kind }} /><Composition id={`H25Scene3-${kind}-9x16`} component={Scene3} width={1080} height={1920} fps={30} durationInFrames={SCENE_COUNT3[kind] * 30} defaultProps={{ kind, port: true }} /></React.Fragment>)}
</>;
