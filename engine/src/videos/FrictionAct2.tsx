// Episode 1, Act 2 (16:9). Data: episodes/friction/act2.ts. Silent on purpose: sound is mixed outside Remotion.
import React, { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import { Hybrid25DStage, StageProps } from "../hybrid25d/Stage";
import "../hybrid25d/sets/school/registerAct2";
import "../hybrid25d/items";
import "../hybrid25d/items2";
import "../hybrid25d/hud";
import "../hybrid25d/hud2";
import { CUT_SIDE } from "../hybrid25d/cutaway";
import type { Beat } from "../hybrid25d/showcase";
import { ACT2 } from "../episodes/friction/act2";
import { FRICTION_CAST } from "../episodes/friction/cast";

const useInter = () => { const [ready, setReady] = useState(false), [h] = useState(() => delayRender("Inter for the canvas signs"));
  useEffect(() => { Promise.all(["800", "900"].map((k) => document.fonts.load(`${k} 40px Inter`))).catch(() => undefined).then(() => { setReady(true); continueRender(h); }); }, [h]); return ready; };
export const FrictionAct2: React.FC<StageProps> = (p) => (useInter() ? <Hybrid25DStage beats={ACT2} cast={FRICTION_CAST} style="v2" shadowMode="crisp" polish {...p} /> : null);

// H25CutawayCheck: the reusable cross-section helper on its own (frame 60 = sneaker vs backpack, 150 = sneaker vs tape, 240 = Marcus)
const CHECK: Beat[] = [
  { id: "cut_pack", from: 0, dur: 90, set: "insert", hud: [{ kind: "cutaway", title: "SAME FLOOR, DIFFERENT GRIP", sides: [CUT_SIDE.youShoe(), CUT_SIDE.pack()] }] },
  { id: "cut_tape", from: 90, dur: 90, set: "insert", hud: [{ kind: "cutaway", title: "SAME FLOOR, DIFFERENT GRIP", sides: [CUT_SIDE.youShoe(), CUT_SIDE.tape()] }] },
  { id: "cut_marcus", from: 180, dur: 90, set: "insert", hud: [{ kind: "cutaway", title: "SAME FLOOR, DIFFERENT GRIP", sides: [CUT_SIDE.youShoe(), CUT_SIDE.marcusShoe()] }] }];
export const CutawayCheck: React.FC = () => (useInter() ? <Hybrid25DStage beats={CHECK} cast={FRICTION_CAST} style="v2" shadowMode="crisp" polish /> : null);
