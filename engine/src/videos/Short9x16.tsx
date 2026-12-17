// YouTube Short 9:16 (1080x1920, 30 fps). Rendered in 1-3 parallel chunks by .github/workflows/render-short.yml.
import React from "react";
import { EpisodeStage, EpisodeProps, episodeMetadata } from "../style/episode";

export const SHORT_DEFAULT_FRAMES = 1800; // 60 s
export const Short9x16: React.FC<EpisodeProps> = (p) => <EpisodeStage {...p} />;
export const shortMetadata = episodeMetadata(SHORT_DEFAULT_FRAMES);
