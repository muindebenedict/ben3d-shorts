// Hybrid25D v1 showcase, 16:9 (flat 2D cel cast inside a low-poly 3D world). Engine: src/hybrid25d/, rules: rules/HYBRID-25D-V1.md.
// Never calls setStyleV9/V10: the Stick3D engine and its comps are untouched.
import React from "react";
import { Hybrid25DStage, StageProps } from "../hybrid25d/Stage";
export const Hybrid25D16x9: React.FC<StageProps> = (p) => <Hybrid25DStage {...p} />;
