// Hybrid25D v2 QA showcase (v2 style tokens + v2 manifest). The v1.5 comps (Hybrid25D16x9 / Hybrid25D9x16) stay the baseline.
import React from "react";
import { Hybrid25DStage, StageProps } from "../hybrid25d/Stage";
import { SHOWCASE_V2 } from "../hybrid25d/showcaseV2";
export const Hybrid25DV2: React.FC<StageProps> = (p) => <Hybrid25DStage beats={SHOWCASE_V2} style="v2" {...p} />;
