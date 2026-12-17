// Long-form 16:9 episode (1920x1080, 30 fps). Rendered in parallel chunks by .github/workflows/render-longform.yml.
import React from "react";
import { EpisodeStage, EpisodeProps, episodeMetadata } from "../style/episode";

export const LONGFORM_DEFAULT_FRAMES = 3600; // 2 min smoke test; 15 min = 27000
export const Longform16x9: React.FC<EpisodeProps> = (p) => <EpisodeStage {...p} />;
export const longformMetadata = episodeMetadata(LONGFORM_DEFAULT_FRAMES);
