// "Every man on Earth vanished" v6: 17 scenes, 9:16 720x1280 30 fps, 41.55 s trimmed voiceover (Bill L. Oxley voice).
// Scene plan + ledger: 02-videos/men-vanish-v6/_ledger.md. Scenes live in ./mv6/ (common, scenesA S1-S8, scenesB S9-S17).
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { Captions } from "../Main";
import { Scene } from "./mv6/common";
import { S1, S2, S3, S4, S5, S6, S7, S8 } from "./mv6/scenesA";
import { S9, S10, S11, S12, S13, S14, S15, S16, S17 } from "./mv6/scenesB";

export const MV6_FRAMES = 1282; // 42.70 s padded voice (0.30 s pre-roll + 0.70 s tail)
export const MenVanishV6: React.FC<{ audio?: boolean }> = ({ audio = false }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    {audio ? <Audio src={staticFile("mix.wav")} /> : null}
    <Scene first start={0} end={3.38} bg="#2a2a5a">{(c) => <S1 {...c} />}</Scene>
    <Scene start={3.38} end={6.18} trans="zoom" bg="#070420">{(c) => <S2 {...c} />}</Scene>
    <Scene start={6.18} end={7.02} trans="whip" bg="#ffd9b0">{(c) => <S3 {...c} />}</Scene>
    <Scene start={7.02} end={7.82} trans="zoom" bg="#8fd0ff">{(c) => <S4 {...c} />}</Scene>
    <Scene start={7.82} end={8.78} trans="whip" bg="#6fb4ff">{(c) => <S5 {...c} />}</Scene>
    <Scene start={8.78} end={10.9} trans="ghost" bg="#1d2f5a">{(c) => <S6 {...c} />}</Scene>
    <Scene start={10.9} end={13.24} trans="zoom" bg="#c9ced8">{(c) => <S7 {...c} />}</Scene>
    <Scene start={13.24} end={16.45} trans="whip" bg="#a8d8ff">{(c) => <S8 {...c} />}</Scene>
    <Scene start={16.45} end={20.22} trans="flash" bg="#bfe4ff">{(c) => <S9 {...c} />}</Scene>
    <Scene start={20.22} end={22.55} trans="ghost" bg="#bfe6e0">{(c) => <S10 {...c} />}</Scene>
    <Scene start={22.55} end={24.78} trans="whip" bg="#ffd36a">{(c) => <S11 {...c} />}</Scene>
    <Scene start={24.78} end={27.12} trans="zoom" bg="#c0408a">{(c) => <S12 {...c} />}</Scene>
    <Scene start={27.12} end={28.98} trans="iris" bg="#1f2a6e">{(c) => <S13 {...c} />}</Scene>
    <Scene start={28.98} end={30.3} trans="ghost" bg="#9fc8f0">{(c) => <S14 {...c} />}</Scene>
    <Scene start={30.3} end={32.96} trans="zoom" bg="#16244a">{(c) => <S15 {...c} />}</Scene>
    <Scene start={32.96} end={37.45} trans="ghost" bg="#2b2244">{(c) => <S16 {...c} />}</Scene>
    <Scene start={37.45} end={42.5} trans="flash" bg="#08062a">{(c) => <S17 {...c} />}</Scene>
    <Captions />
  </AbsoluteFill>
);
