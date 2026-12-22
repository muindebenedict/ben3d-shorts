import React, { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import "@fontsource/inter/800.css";
import { Hybrid25DStage } from "../../hybrid25d/Stage";
import { castPresets } from "../../hybrid25d/characters";
import type { Beat } from "../../hybrid25d/showcase";
import { PROOF } from "./beats";
const Film: React.FC<{ beats: Beat[] }> = ({ beats }) => {
  const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter"));
  useEffect(() => { document.fonts.load("800 40px Inter").catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]);
  return ready ? <Hybrid25DStage beats={beats} cast={castPresets} style="v2" shadowMode="crisp" fluid /> : null;
};
export const ProofFilm: React.FC = () => <Film beats={PROOF} />;
