// Episode 1, Act 3 (16:9): the science fair. Data: episodes/friction/act3.ts. Silent on purpose: sound is mixed outside Remotion.
import React, { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Hybrid25DStage, StageProps } from "../hybrid25d/Stage";
import "../hybrid25d/sets/school/registerAct3";
import "../hybrid25d/items";
import "../hybrid25d/items2";
import "../hybrid25d/items3";
import "../hybrid25d/items4";
import "../hybrid25d/hud";
import "../hybrid25d/hud2";
import "../hybrid25d/hud3";
import "../hybrid25d/cutaway";
import { ACT3 } from "../episodes/friction/act3";
import { FRICTION_CAST } from "../episodes/friction/cast";

const useInter = () => { const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter for the canvas signs"));
  useEffect(() => { Promise.all(["800", "900"].map((k) => document.fonts.load(`${k} 40px Inter`))).catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]); return ready; };
export const FrictionAct3: React.FC<StageProps> = (p) => (useInter() ? <Hybrid25DStage beats={ACT3} cast={FRICTION_CAST} style="v2" shadowMode="crisp" polish {...p} /> : null);
