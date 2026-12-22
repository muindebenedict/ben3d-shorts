// Episode 1 "What If You Could Control Your Friction Every Morning?", Act 1 (16:9). Data: episodes/friction/act1.ts.
// Sound is mixed outside Remotion (tools/audio_mix.py), so the composition is silent on purpose.
import React, { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Hybrid25DStage, StageProps } from "../hybrid25d/Stage";
import "../hybrid25d/sets/school";
import "../hybrid25d/items";
import "../hybrid25d/hud";
import { ACT1 } from "../episodes/friction/act1";
import { FRICTION_CAST } from "../episodes/friction/cast";

export const FrictionAct1: React.FC<StageProps> = (p) => {
  const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter for the canvas signs"));
  // canvas textures (signs, WALK mat, watch) are painted once, so the font has to be there before the first frame
  useEffect(() => { Promise.all(["800", "900"].map((k) => document.fonts.load(`${k} 40px Inter`))).catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]);
  return ready ? <Hybrid25DStage beats={ACT1} cast={FRICTION_CAST} style="v2" shadowMode="crisp" polish {...p} /> : null;
};
