// Camera demo: the same small scene with static cuts and with camera flow 3 (beats.ts). Compositions CamDemoBefore / CamDemoAfter (16:9) and CamDemoAfter9x16.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Hybrid25DStage, StageProps } from "../../hybrid25d/Stage";
import "../../hybrid25d/kit3";
import { AFTER, BEFORE } from "./beats";

const useInter = () => { const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter")); useEffect(() => { Promise.all(["800", "900"].map((k) => document.fonts.load(`${k} 40px Inter`))).catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]); return ready; };
const Tag: React.FC<{ text: string; col: string }> = ({ text, col }) => <AbsoluteFill><div style={{ position: "absolute", left: 72, top: 72, padding: "10px 26px 12px", borderRadius: 16, background: col, color: "#FFFFFF", font: "900 40px Inter", letterSpacing: 1 }}>{text}</div></AbsoluteFill>;
export const CamDemoBefore: React.FC<StageProps> = (p) => (useInter() ? <AbsoluteFill><Hybrid25DStage beats={BEFORE} style="v2" shadowMode="crisp" fluid {...p} /><Tag text="BEFORE" col="#5B6275" /></AbsoluteFill> : null);
export const CamDemoAfter: React.FC<StageProps> = (p) => (useInter() ? <AbsoluteFill><Hybrid25DStage beats={AFTER} style="v2" shadowMode="crisp" fluid {...p} /><Tag text="AFTER" col="#D9482B" /></AbsoluteFill> : null);
