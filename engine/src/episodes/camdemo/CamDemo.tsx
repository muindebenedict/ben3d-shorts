// Camera sample at story pace (beats.ts): composition CamDemoStory, 16:9, silent. The voice is laid under it outside Remotion.
import React, { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Hybrid25DStage, StageProps } from "../../hybrid25d/Stage";
import "../../hybrid25d/hud";
import "../../hybrid25d/kit3";
import { LATE_CAST, STORY } from "./beats";

const useInter = () => { const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter")); useEffect(() => { Promise.all(["800", "900"].map((k) => document.fonts.load(`${k} 40px Inter`))).catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]); return ready; };
export const CamDemoStory: React.FC<StageProps> = (p) => (useInter() ? <Hybrid25DStage beats={STORY} cast={LATE_CAST} style="v2" shadowMode="crisp" fluid {...p} /> : null);
