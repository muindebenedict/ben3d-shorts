// Crowd benchmark comps (not part of the showcase): the family walk shot (showcase frames 540-629) with and without
// 4 held background extras standing on the court. Measures the per-frame cost of extras vs the 3-character baseline.
import React from "react";
import { Hybrid25DStage } from "./Stage";
import { SHOWCASE, Beat } from "./showcase";
import type { ActorTrack } from "./performance";

const walk = SHOWCASE.find((b) => b.id === "walk")!;
const extra = (id: string, x: number, z: number, facing: 1 | -1): ActorTrack => ({ id, mode: "stand", calm: true, path: [{ t: 0, p: [x, 0, z] }],
  keys: [{ t: 0, view: "three_quarter", facing, expr: "calm", arms: "relaxed" }] });
export const crowdBeats = (extras: boolean): Beat[] => [{ ...walk, id: extras ? "crowd" : "walk3", from: -30, dur: 180, badges: [], captions: [], vfx: [],
  actors: [...(walk.actors ?? []), ...(extras ? [extra("extra_3", -4.6, -0.4, 1), extra("extra_8", -1.6, -0.9, 1), extra("extra_21", 1.2, -0.6, -1), extra("extra_42", 3.4, -0.2, -1)] : [])] }];
export const CrowdBench: React.FC<{ extras?: boolean }> = ({ extras = true }) => <Hybrid25DStage beats={crowdBeats(extras)} />;
