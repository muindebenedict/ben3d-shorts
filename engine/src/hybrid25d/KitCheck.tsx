// H25KitCheck: one hallway shot that uses the reusable shot devices together, so a still proves they work in the real stage:
// callout with a dotted leader, dotted force vectors, whole-head tint, fading gag mark, back-view foreground, soft crowd.
import React, { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Hybrid25DStage } from "./Stage";
import "./sets/school";
import "./items";
import "./hud";
import type { Beat } from "./showcase";
import { HALL_L } from "../episodes/friction/bands";
import { castPresets, crowdRow, EMO } from "./characters";

const X = 1.5;
const BEATS: Beat[] = [{ id: "kit", from: 0, dur: 90, set: "hallway", light: HALL_L, cam: { a: { pos: [X, 1.35, 5.2], look: [X, 0.95, 0.2], fov: 40 }, b: { pos: [X + 0.3, 1.3, 4.9], look: [X, 0.95, 0.2], fov: 40 }, ease: "inout" },
  actors: [{ id: "marcus", mode: "stand", path: [{ t: 0, p: [X + 0.55, 0, 0.4] }], keys: [{ t: 0, facing: -1, expr: "proud", arms: "hips" }], mark: { kind: "scuff", keys: [{ t: 0, v: 1 }, { t: 3, v: 0.6 }] } },
    { id: "nervous_freshman", mode: "stand", path: [{ t: 0, p: [X - 0.75, 0, 0.5] }], keys: [{ t: 0, facing: 1, expr: "flustered", arms: "belly" }], headTint: { col: EMO.embarrassed, keys: [{ t: 0, v: 0 }, { t: 1, v: 0.9 }] } }],
  items: [{ kind: "crowd", q: 0.8, soft: 2.4, haze: 0.1, list: crowdRow({ n: 6, x0: X - 3.4, dx: 1.35, z: -1, dz: 0.1, pose: "stand_watch", seed: 5 }) }, { kind: "crowd", q: 0.6, order: 30, list: [{ who: "c_teacher", pose: "back_view", soft: 5, shadow: 0, path: [{ t: 0, p: [X - 1.35, 0, 2.9] }] }] }],
  hud: [{ kind: "callout", at: [X + 0.75, 0.08, 0.5], x: 0.8, y: 0.8, t0: 0.2, t1: 9, text: "FULL GRIP", sub: "rubber on tile" }, { kind: "vectors", t0: 0.3, list: [{ from: [X + 0.95, 0.35, 0.5], to: [X + 1.75, 0.35, 0.5], label: "PUSH", n: 2, col: "#3E9CD8" }, { from: [X + 0.3, 0.05, 0.75], to: [X - 0.35, 0.05, 0.75], label: "FRICTION" }] }], sfx: [] }];
export const KitCheck: React.FC = () => {
  const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter"));
  useEffect(() => { Promise.all(["800", "900"].map((k) => document.fonts.load(`${k} 40px Inter`))).catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]);
  return ready ? <Hybrid25DStage beats={BEATS} cast={castPresets} style="v2" shadowMode="crisp" polish /> : null;
};
