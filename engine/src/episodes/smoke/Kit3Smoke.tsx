// Composition of the kit 3 smoke test (see beats.ts). Rendered at 1280x720 with --scale by .github/workflows/smoke-h25.yml.
import React, { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Hybrid25DStage } from "../../hybrid25d/Stage";
import { castPresets } from "../../hybrid25d/characters";
import { SMOKE } from "./beats";

export const Kit3Smoke: React.FC = () => {
  const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter"));
  useEffect(() => { Promise.all(["800", "900"].map((k) => document.fonts.load(`${k} 40px Inter`))).catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]);
  return ready ? <Hybrid25DStage beats={SMOKE} cast={castPresets} style="v2" shadowMode="crisp" polish /> : null;
};
